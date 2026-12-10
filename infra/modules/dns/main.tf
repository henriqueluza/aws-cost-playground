locals {
  domain_names = {
    site = var.site_domain
    api  = "api.${var.site_domain}"
    auth = "auth.${var.site_domain}"
  }

  # O CloudFront (site) e o domínio do Cognito (auth) só aceitam certificado em us-east-1; o
  # domínio regional da API exige a região da API (ADR-0002).
  certificate_regions = { site = "us-east-1", auth = "us-east-1", api = var.api_region }
}

# A zona é do autor: o módulo só a lê, nunca a cria nem a apaga.
data "aws_route53_zone" "this" {
  name         = var.zone_name
  private_zone = false
}

# Um certificado por nome, sem SANs, cada um na região de `local.certificate_regions`.
resource "aws_acm_certificate" "this" {
  for_each = local.domain_names

  region            = local.certificate_regions[each.key]
  domain_name       = each.value
  validation_method = "DNS"

  # Na troca, o novo nasce antes: o antigo segue em uso no CloudFront, na API ou no Cognito.
  lifecycle {
    create_before_destroy = true
  }
}

# Sem allow_overwrite: registro manual com o mesmo nome faz o apply falhar.
resource "aws_route53_record" "validation" {
  for_each = aws_acm_certificate.this

  zone_id = data.aws_route53_zone.this.zone_id
  name    = one(each.value.domain_validation_options).resource_record_name
  type    = one(each.value.domain_validation_options).resource_record_type
  records = [one(each.value.domain_validation_options).resource_record_value]
  ttl     = 60
}

resource "aws_acm_certificate_validation" "this" {
  for_each = aws_acm_certificate.this

  region                  = local.certificate_regions[each.key]
  certificate_arn         = each.value.arn
  validation_record_fqdns = [aws_route53_record.validation[each.key].fqdn]
}

# Um bloco por alias (não for_each): cada alvo é um nó próprio no grafo e evita ciclo com o Cognito.
resource "aws_route53_record" "site" {
  count = var.site_alias == null ? 0 : 1

  zone_id = data.aws_route53_zone.this.zone_id
  name    = local.domain_names.site
  type    = "A"

  alias {
    name                   = var.site_alias.name
    zone_id                = var.site_alias.zone_id
    evaluate_target_health = false
  }
}

resource "aws_route53_record" "api" {
  count = var.api_alias == null ? 0 : 1

  zone_id = data.aws_route53_zone.this.zone_id
  name    = local.domain_names.api
  type    = "A"

  alias {
    name                   = var.api_alias.name
    zone_id                = var.api_alias.zone_id
    evaluate_target_health = false
  }
}

resource "aws_route53_record" "auth" {
  count = var.auth_alias == null ? 0 : 1

  zone_id = data.aws_route53_zone.this.zone_id
  name    = local.domain_names.auth
  type    = "A"

  alias {
    name                   = var.auth_alias.name
    zone_id                = var.auth_alias.zone_id
    evaluate_target_health = false
  }
}
