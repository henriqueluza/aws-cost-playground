# Ambiente de desenvolvimento reproduzível: o mesmo Node do CI (web/.nvmrc), Python 3.14 e uv 0.13.8.
# Usado pelo Dev Container e pelo compose.yaml (zip e perl/shasum: scripts/build-functions.sh e seus testes).
# Não leva código, credencial nem configuração da AWS.
FROM node:26-bookworm-slim@sha256:c54438ba7af5c051f986abcbd084d07111a0c442343f3c27941806a4dddcb57c

COPY --from=ghcr.io/astral-sh/uv:0.13.8@sha256:5cc1805e2426484abca4ad46ea783bab281fdb225fd82d8ce6d66a81254bac85 /uv /uvx /usr/local/bin/

ENV UV_PYTHON_INSTALL_DIR=/opt/uv-python \
    UV_LINK_MODE=copy \
    UV_LOCKED=1

RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates git make perl zip \
    && rm -rf /var/lib/apt/lists/* \
    && uv python install 3.14 \
    && chmod -R a+rX /opt/uv-python \
    && mkdir -p /workspace/web/node_modules /workspace/api/.venv /workspace/pricing/.venv \
    && chown -R node:node /workspace

USER node
WORKDIR /workspace
