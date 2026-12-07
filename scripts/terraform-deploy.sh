#!/usr/bin/env bash
# Terraform do deploy: plan, plan-guard e aplicação do plano salvo (#321; antes inline em
# deploy-*.yml). Só roda no CI, com o papel de deploy; agentes nunca o executam.
#
# Uso (dentro do diretório do ambiente): scripts/terraform-deploy.sh <rótulo do ambiente>
# Entrada: TF_STATE_BUCKET e as TF_VAR_*. Usa RUNNER_TEMP (padrão /tmp).
# O plan-guard é sempre o deste checkout (infra/tools/plan_guard.py), nunca o do SHA
# publicado. Plano com delete/replace/forget para o deploy: não há liberação por label.
# Saída (GITHUB_OUTPUT): site_bucket, distribution_id, site_url, api_base_url, function_names.
# O outputs.json fica em $RUNNER_TEMP para os passos seguintes; o plan.json é apagado.
set -euo pipefail

if [ "$#" -ne 1 ]; then
  echo "uso: $0 <rótulo do ambiente>" >&2
  exit 2
fi
label="$1"
tmp="${RUNNER_TEMP:-/tmp}"
guard="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)/infra/tools/plan_guard.py"

terraform init -input=false -lockfile=readonly -backend-config="bucket=$TF_STATE_BUCKET"
terraform plan -input=false -out="$tmp/tfplan"
terraform show -json "$tmp/tfplan" > "$tmp/plan.json"
code=0
python3 "$guard" "$tmp/plan.json" || code=$?
rm -f "$tmp/plan.json"
if [ "$code" -ne 0 ]; then
  echo "::error::plan-guard reprovou o plano de $label (código $code); o deploy parou antes da aplicação" >&2
  exit 1
fi
terraform apply -input=false "$tmp/tfplan"
terraform output -json > "$tmp/outputs.json"
site_bucket=$(jq -er '.site_bucket_name.value' "$tmp/outputs.json")
distribution_id=$(jq -er '.site_distribution_id.value' "$tmp/outputs.json")
site_url=$(jq -er '.site_url.value' "$tmp/outputs.json")
api_base_url=$(jq -er '.site_config.value.apiBaseUrl' "$tmp/outputs.json")
function_names=$(jq -er '[.function_names.value[]] | join(" ")' "$tmp/outputs.json")
if [ -n "${GITHUB_OUTPUT:-}" ]; then
  {
    echo "site_bucket=$site_bucket"
    echo "distribution_id=$distribution_id"
    echo "site_url=$site_url"
    echo "api_base_url=$api_base_url"
    echo "function_names=$function_names"
  } >> "$GITHUB_OUTPUT"
fi
