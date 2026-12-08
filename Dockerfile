# syntax=docker/dockerfile:1

# A mesma versão do Node usada no desenvolvimento: o código depende do suporte nativo a TypeScript e de --conditions
ARG NODE_VERSION=26

# ---- deps: dependências de produção, sem as de desenvolvimento (tsc, biome, drizzle-kit...) ----
FROM node:${NODE_VERSION}-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
# --ignore-scripts: o "prepare" chama o husky, que não existe (nem faz sentido) na imagem
RUN --mount=type=cache,target=/root/.npm \
    npm ci --omit=dev --ignore-scripts \
    && npm rebuild bcrypt

# ---- build: compila o TypeScript para dist/ ----
FROM node:${NODE_VERSION}-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm \
    npm ci --ignore-scripts
COPY tsconfig.json ./
COPY src ./src
RUN npm run build

# ---- runtime: só o necessário para rodar o JavaScript compilado ----
FROM node:${NODE_VERSION}-slim AS runtime
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000

COPY --from=deps --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
# package.json é necessário em runtime: "type": "module" e o mapa de imports "#/*" (que aponta para dist/)
COPY --chown=node:node package.json ./

# Não roda como root
USER node

EXPOSE 3000

# Por padrão sobe a API; o worker usa a mesma imagem com outro comando: ["node", "dist/worker.js"]
CMD ["node", "dist/server.js"]
