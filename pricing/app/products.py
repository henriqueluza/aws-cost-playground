"""Leitura defensiva dos itens do `PriceList` (formato `aws_v1`) e conversão em faixas."""

import json
import re
from collections.abc import Collection, Mapping, Sequence
from decimal import Decimal
from types import MappingProxyType

from app.model import Dimension, FreeTier, Price, PricingError, Product, Tier, decimal_text

_MAX_RAW = 200_000
_MAX_FAMILY = 128
_MAX_UNIT = 64
_MAX_TIERS = 16
_SKU = re.compile(r"[A-Za-z0-9]{1,64}")
_FORMAT = "item do PriceList fora do formato"


def _obj(value: object) -> Mapping[str, object]:
    """Exige objeto JSON."""
    if not isinstance(value, dict):
        raise PricingError(_FORMAT)
    return value


def _text(value: object, max_len: int, min_len: int = 1) -> str:
    """Exige string com tamanho entre `min_len` e `max_len`."""
    if not isinstance(value, str) or not min_len <= len(value) <= max_len:
        raise PricingError(_FORMAT)
    return value


def _num(text: str) -> Decimal:
    """Decimal de um texto no formato `decimal_text` (revalida o formato)."""
    return Decimal(decimal_text(text))


def _attributes(value: object) -> Mapping[str, str]:
    """Atributos do produto: só valores string, em mapeamento imutável."""
    attributes: dict[str, str] = {}
    for key, item in _obj(value).items():
        if not isinstance(item, str):
            raise PricingError("atributo do produto fora do formato")
        attributes[key] = item
    return MappingProxyType(attributes)


def _dimension(value: object) -> Dimension:
    """Uma `priceDimension` do termo OnDemand; ignora descrição, rateCode e appliesTo."""
    data = _obj(value)
    unit = _text(data.get("unit"), _MAX_UNIT)
    begin = decimal_text(data.get("beginRange"))
    end_raw = data.get("endRange")
    end = None if end_raw == "Inf" else decimal_text(end_raw)
    usd = decimal_text(_obj(data.get("pricePerUnit")).get("USD"))
    if end is not None and _num(end) <= _num(begin):
        raise PricingError("faixa de preço com fim antes do início")
    return Dimension(unit, begin, end, usd)


def _other_currency(term: object) -> bool:
    """Termo cujas dimensões só têm preço em moeda que não é USD (ex.: CNY da China)."""
    dimensions = _obj(_obj(term).get("priceDimensions"))
    prices = [_obj(_obj(d).get("pricePerUnit")) for d in dimensions.values()]
    return bool(prices) and all(p and "USD" not in p for p in prices)


def _dimensions(terms: object) -> tuple[Dimension, ...] | None:
    """Dimensões do único termo OnDemand em USD, ordenadas por início; outros termos são ignorados.

    A resposta real traz, para o mesmo SKU, itens extras só em outra moeda (CNY, termos da
    China): são descartados. `None` se todos os termos OnDemand são de outra moeda.
    """
    on_demand = _obj(_obj(terms).get("OnDemand", {}))
    usd = {key: term for key, term in on_demand.items() if not _other_currency(term)}
    if on_demand and not usd:
        return None
    if len(usd) > 1:
        raise PricingError("mais de um termo OnDemand no produto")
    found = [
        _dimension(item)
        for term in usd.values()
        for item in _obj(_obj(term).get("priceDimensions")).values()
    ]
    return tuple(sorted(found, key=lambda x: _num(x.begin)))


def parse_product(raw: object) -> Product | None:
    """Valida um item do `PriceList` (string JSON, entrada não confiável).

    `None` para o item que só tem preço em outra moeda que não USD (não é preço do catálogo).
    """
    if not isinstance(raw, str) or len(raw) > _MAX_RAW:
        raise PricingError(_FORMAT)
    try:
        parsed = json.loads(raw)
    except ValueError, RecursionError:
        raise PricingError("item do PriceList não é JSON válido") from None
    data = _obj(parsed)
    product = _obj(data.get("product"))
    sku = product.get("sku")
    if not isinstance(sku, str) or _SKU.fullmatch(sku) is None:
        raise PricingError("SKU do PriceList fora do formato")
    try:
        family = _text(product.get("productFamily", ""), _MAX_FAMILY, min_len=0)
        attributes = _attributes(product.get("attributes", {}))
        dimensions = _dimensions(data.get("terms", {}))
    except PricingError as exc:
        # As mensagens internas são fixas; o SKU já foi validado acima.
        raise PricingError(f"{exc} (SKU {sku})") from None
    if dimensions is None:
        return None
    return Product(sku, family, attributes, dimensions)


def tiers(dimensions: Sequence[Dimension]) -> tuple[Tier, ...]:
    """Converte dimensões contíguas a partir de 0 em faixas do catálogo; a última é aberta."""
    if not 1 <= len(dimensions) <= _MAX_TIERS:
        raise PricingError("quantidade de faixas fora do limite")
    if len({x.unit for x in dimensions}) != 1:
        raise PricingError("faixas com unidades diferentes")
    ordered = sorted(dimensions, key=lambda x: _num(x.begin))
    expected = Decimal(0)
    for index, current in enumerate(ordered):
        is_last = index == len(ordered) - 1
        end = None if current.end is None else _num(current.end)
        begin = _num(current.begin)
        if begin != expected or (end is None) != is_last or (end is not None and end <= begin):
            raise PricingError("faixas sem continuidade a partir de zero")
        if end is not None:
            expected = end
    return tuple(Tier(up_to=x.end, unit_price=x.usd) for x in ordered)


def single_product(found: Sequence[Product], sku: str) -> Product | None:
    """O único produto que casou com o SKU; `None` se nenhum casou, erro se houver mais de um."""
    if len(found) > 1:
        raise PricingError(f"mais de um produto da AWS: {sku}")
    return found[0] if found else None


def check_units(product: Product, sku: str, aws_units: str | Collection[str]) -> None:
    """Recusa dimensão em outra unidade (preço por 1.000 unidades daria custo 1.000x)."""
    allowed = frozenset({aws_units}) if isinstance(aws_units, str) else aws_units
    if any(d.unit not in allowed for d in product.dimensions):
        raise PricingError(f"unidade da AWS inesperada: {sku}")


def build_price(
    product: Product,
    sku: str,
    description: str,
    unit: str,
    aws_units: str | Collection[str],
    free: FreeTier | None = None,
    *,
    every_tier_priced: bool = False,
) -> Price:
    """Monta o `Price` conferindo unidade e preço zero (zero sai sempre "0", por `decimal_text`).

    Faixa grátis contaria a franquia duas vezes (ou seria franquia não declarada). Por padrão
    só a primeira faixa é conferida; `every_tier_priced` confere todas.
    """
    check_units(product, sku, aws_units)
    if every_tier_priced:
        if any(d.usd == "0" for d in product.dimensions):
            raise PricingError(f"faixa sem preço: {sku}")
        return Price(sku, description, unit, tiers(product.dimensions), free)
    price_tiers = tiers(product.dimensions)
    if price_tiers[0].unit_price == "0":
        raise PricingError(f"primeira faixa sem preço: {sku}")
    return Price(sku, description, unit, price_tiers, free)
