#!/usr/bin/env bash
# Publica o zip das Lambdas no bucket de artefatos (#321; antes inline em deploy-*.yml).
#
# Uso: scripts/publish-package.sh <functions.zip> <chave s3> <bucket>
#
# A primeira escrita vence (If-None-Match): um "re-run all jobs" reconstrói o zip com outros
# bytes, e sobrescrever a chave trocaria o código de um commit já publicado. Se a chave já
# existe, só segue quando o checksum guardado é o do zip (falha fechada nos demais casos).
# Saída (GITHUB_OUTPUT, se definido): package_key e code_sha256 (base64 do digest binário).
# Código: 0 ok; 1 recusado ou falha; 2 uso incorreto.
set -euo pipefail

if [ "$#" -ne 3 ]; then
  echo "uso: $0 <functions.zip> <chave> <bucket>" >&2
  exit 2
fi
zip="$1" key="$2" bucket="$3"
[ -f "$zip" ] || { echo "::error::pacote ausente: $(basename "$zip")" >&2; exit 2; }

err=$(mktemp)
trap 'rm -f "$err"' EXIT
b64=$(openssl dgst -sha256 -binary "$zip" | base64)
if aws s3api put-object --bucket "$bucket" --key "$key" --body "$zip" \
  --checksum-algorithm SHA256 --checksum-sha256 "$b64" --if-none-match '*' \
  > /dev/null 2> "$err"; then
  :
elif grep -qE 'PreconditionFailed|ConditionalRequestConflict' "$err"; then
  stored=$(aws s3api head-object --bucket "$bucket" --key "$key" \
    --checksum-mode ENABLED --query ChecksumSHA256 --output text)
  if [ -z "$stored" ] || [ "$stored" = "None" ]; then
    echo "::error::o objeto $key já existe sem checksum SHA256; recusado (falha fechada)" >&2
    exit 1
  fi
  if [ "$stored" != "$b64" ]; then
    echo "::error::$key já existe com outro conteúdo; recusado (falha fechada). Use um commit novo, ou Re-run failed jobs se o artefato original não tiver sido refeito" >&2
    exit 1
  fi
else
  cat "$err" >&2
  echo "::error::falha ao gravar o pacote $key no bucket de artefatos" >&2
  exit 1
fi
if [ -n "${GITHUB_OUTPUT:-}" ]; then
  {
    echo "package_key=$key"
    echo "code_sha256=$b64"
  } >> "$GITHUB_OUTPUT"
fi
