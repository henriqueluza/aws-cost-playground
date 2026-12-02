#!/usr/bin/env bash
# Espera as Lambdas atualizarem e confere o CodeSha256 (#321; antes inline em deploy-*.yml).
#
# Uso: scripts/verify-functions.sh <nomes separados por espaço> <code_sha256 esperado>
# O Terraform já troca o código quando a chave muda; aqui só se espera e confere.
set -euo pipefail

if [ "$#" -ne 2 ]; then
  echo "uso: $0 <nomes das funções> <code_sha256>" >&2
  exit 2
fi
names="$1" expected="$2"
[ -n "$names" ] || { echo "::error::nenhuma função nas saídas do Terraform" >&2; exit 1; }
for fn in $names; do
  aws lambda wait function-updated-v2 --function-name "$fn"
  actual=$(aws lambda get-function-configuration --function-name "$fn" --query CodeSha256 --output text)
  if [ "$actual" != "$expected" ]; then
    echo "::error::a função $fn não roda o pacote esperado (CodeSha256 diferente)" >&2
    exit 1
  fi
done
