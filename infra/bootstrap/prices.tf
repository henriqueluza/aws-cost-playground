# Papel `prices`: usado pelo workflow semanal (e manual) que gera o catálogo de preços e
# abre um PR. Só lê a Price List Query API, que é dado público; não toca em nada da conta.
resource "aws_iam_role" "prices" {
  name                 = "acp-ci-prices"
  description          = "leitura da Price List API pelo workflow de precos"
  max_session_duration = 3600

  # O workflow roda por agenda e por disparo manual, sem environment: o `sub` é o do branch.
  # `StringEquals` nas três condições: sem curinga, nenhum outro repositório, branch,
  # environment ou `pull_request` casa com o `sub`, e só o arquivo `prices.yml` em `main`
  # casa com o `job_workflow_ref` (#327). Esse claim não leva os IDs numéricos: o formato é
  # `<dono>/<repo>/<caminho do workflow>@<ref>`, visto num token real no PR #388.
  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Sid       = "GitHubMainBranch"
      Effect    = "Allow"
      Principal = { Federated = aws_iam_openid_connect_provider.github.arn }
      Action    = "sts:AssumeRoleWithWebIdentity"
      Condition = {
        StringEquals = {
          "${local.oidc_host}:aud"              = "sts.amazonaws.com"
          "${local.oidc_host}:sub"              = "${local.github_sub_prefix}:ref:refs/heads/main"
          "${local.oidc_host}:job_workflow_ref" = "${local.github_owner}/${local.github_repo}/.github/workflows/prices.yml@refs/heads/main"
        }
      }
    }]
  })

  lifecycle {
    prevent_destroy = true
  }
}

# A Price List não aceita ARN no `Resource` nem tem chave de condição própria (Service
# Authorization Reference, "AWS Price List"): `*` é a única forma de conceder a ação.
# A ação é uma só, sem curinga, e só lê preço público.
#trivy:ignore:AVD-AWS-0057
resource "aws_iam_role_policy" "prices_get_products" {
  name = "get-products"
  role = aws_iam_role.prices.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Sid      = "PriceListGetProducts"
      Effect   = "Allow"
      Action   = "pricing:GetProducts"
      Resource = "*"
    }]
  })
}
