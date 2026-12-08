# Atalhos de desenvolvimento. Os mesmos comandos de qualidade do CI (CLAUDE.md, "Comandos de qualidade").
# uv falha se o lock estiver desatualizado, como no CI
export UV_LOCKED := 1

.PHONY: help setup dev dev-api dev-local-api check check-web check-api check-pricing e2e

help: ## lista os alvos
	@grep -E '^[a-z-]+:.*## ' $(MAKEFILE_LIST) | awk -F':.*## ' '{printf "  %-14s %s\n", $$1, $$2}'

setup: ## instala as dependências pelos lockfiles (npm ci, uv sync --locked)
	cd web && npm ci
	cd api && uv sync --locked
	cd pricing && uv sync --locked

dev: ## site com login e API simulados em http://localhost:5173
	cd web && npm run dev

dev-api: ## API local em http://localhost:8000 (DynamoDB em memória do moto)
	cd api && uv run python -m dev.server

dev-local-api: ## site falando com a API local (rode `make dev-api` em outro terminal)
	cd web && VITE_LOCAL_API=true npm run dev

check: check-web check-api check-pricing ## qualidade de web/, api/ e pricing/

check-web: ## prettier, eslint, tsc, vitest e build
	cd web && npx prettier --check . && npx eslint . && npx tsc --noEmit && npm test -- --run && npm run build

check-api: ## ruff, mypy, import-linter e pytest
	cd api && uv run ruff format --check . && uv run ruff check . && uv run mypy app && uv run lint-imports && uv run pytest -q --cov

check-pricing: ## ruff, mypy, import-linter e pytest
	cd pricing && uv run ruff format --check . && uv run ruff check . && uv run mypy app && uv run lint-imports && uv run pytest -q --cov

e2e: ## Playwright contra o build de produção (exige `npx playwright install chromium`)
	cd web && npx playwright test
