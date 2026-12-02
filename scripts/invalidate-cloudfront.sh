#!/usr/bin/env bash
# Invalida o CloudFront e espera concluir (#321; antes inline em deploy-*.yml).
#
# Uso: scripts/invalidate-cloudfront.sh <distribution_id>
# Um caminho só (`/*`) cabe na cota grátis de 1000 caminhos/mês e cobre `/`.
set -euo pipefail

if [ "$#" -ne 1 ]; then
  echo "uso: $0 <distribution_id>" >&2
  exit 2
fi
id="$1"
inv=$(aws cloudfront create-invalidation --distribution-id "$id" --paths '/*' --query Invalidation.Id --output text)
aws cloudfront wait invalidation-completed --distribution-id "$id" --id "$inv"
