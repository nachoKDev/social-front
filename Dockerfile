# Build stage (bullseye para evitar múltiples binarios musl de Rollup y acelerar)
FROM node:20-bullseye-slim AS build
ENV npm_config_platform=linux npm_config_arch=x64 npm_config_target_arch=x64 npm_config_build_from_source=false
WORKDIR /app
COPY package*.json .npmrc ./
# Instala dependencias sin barras de progreso/audit para builds más rápidos/estables.
# Se usa caché de npm entre builds (BuildKit) para evitar re-descargas.
RUN --mount=type=cache,target=/root/.npm \
  npm install --legacy-peer-deps --no-audit --progress=false --fund=false \
    --registry=https://registry.npmjs.org --fetch-retries=3 --fetch-timeout=60000
COPY . .
RUN npm run build

# Runtime stage
FROM nginx:1.27-alpine
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
