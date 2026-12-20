# Build de produção da API. O contexto deve ser a raiz do monorepo:
#   docker build -f apps/api/Dockerfile .
ARG NODE_VERSION=24.12.0

FROM node:${NODE_VERSION} AS base
ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH
RUN corepack enable
WORKDIR /usr/app

# Isola apenas a API e os pacotes de que ela depende
FROM base AS pruner
COPY . .
RUN pnpm dlx turbo@2.11.17 prune @repo/api --docker

FROM base AS builder
ENV NODE_ENV=build
COPY --from=pruner /usr/app/out/json/ .
# O postinstall da API roda `prisma generate`, que precisa do schema
COPY --from=pruner /usr/app/out/full/apps/api/prisma ./apps/api/prisma
RUN pnpm install --frozen-lockfile
COPY --from=pruner /usr/app/out/full/ .
RUN pnpm turbo run build --filter=@repo/api
# Gera uma pasta autocontida apenas com as dependências de produção
RUN pnpm --filter=@repo/api deploy --prod --legacy /prod/api \
    && cd /prod/api \
    && npx prisma generate

# ---

FROM node:${NODE_VERSION} AS production
ENV NODE_ENV=production
WORKDIR /usr/app

COPY --from=builder --chown=node:node /prod/api/ ./
COPY --from=builder --chown=node:node /usr/app/apps/api/dist/ ./dist/
COPY --chown=node:node apps/api/.env ./.env

USER node

CMD ["sh", "-c", "npx prisma migrate deploy && node dist/src/infra/main.js"]
