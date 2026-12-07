#!/usr/bin/env bash
# Valida e publica o /config.json real (#321; antes inline em deploy-*.yml).
#
# Uso: scripts/publish-config.sh <outputs.json do Terraform> <config.json a gerar> <bucket>
# Exige apiBaseUrl e cognitoAuthority com https:// e cognitoClientId não vazio.
set -euo pipefail

if [ "$#" -ne 3 ]; then
  echo "uso: $0 <outputs.json> <config.json> <bucket>" >&2
  exit 2
fi
outputs="$1" config="$2" bucket="$3"
jq -e '
  (.site_config.value.apiBaseUrl | type == "string" and startswith("https://"))
  and (.site_config.value.cognitoAuthority | type == "string" and startswith("https://"))
  and (.site_config.value.cognitoClientId | type == "string" and length > 0)
' "$outputs" > /dev/null || {
  echo "::error::site_config inválido: exigem-se apiBaseUrl e cognitoAuthority (https://) e cognitoClientId" >&2
  exit 1
}
jq -c '.site_config.value' "$outputs" > "$config"
aws s3 cp "$config" "s3://$bucket/config.json" --content-type application/json
