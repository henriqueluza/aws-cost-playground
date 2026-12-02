#!/usr/bin/env bash
# Publica o site no bucket (#321; antes inline em deploy-*.yml).
#
# Uso: scripts/publish-site.sh <diretório do site> <bucket>
# Sem `--delete` nem `sync`: os assets com hash da versão anterior continuam no bucket (o
# rollback precisa deles) e por isso os assets sobem primeiro. O Cache-Control vem da response
# headers policy do CloudFront. O config.json do bundle (valores de dev) nunca vai: o
# publish-config.sh publica o real.
set -euo pipefail

if [ "$#" -ne 2 ]; then
  echo "uso: $0 <diretório do site> <bucket>" >&2
  exit 2
fi
site="${1%/}" bucket="$2"
[ -d "$site" ] || { echo "::error::diretório do site ausente" >&2; exit 2; }
if [ -d "$site/assets" ]; then
  aws s3 cp "$site/assets" "s3://$bucket/assets" --recursive
fi
aws s3 cp "$site" "s3://$bucket" --recursive --exclude "assets/*" --exclude "config.json"
