FROM node:26.15.1-alpine AS builder
WORKDIR /app
# better-sqlite3 has no prebuilt binary for this Node/musl combination and is compiled from source.
RUN apk add --no-cache python3 make g++
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:26.15.1-alpine AS production
WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder /app/.output ./
# Nuxt Content writes its SQLite database to .data/content at runtime; the app runs as non-root.
RUN mkdir -p .data/content && chown -R node:node .data
USER node
# Reported by GET /version; the deploy workflow passes the commit SHA.
ARG VERSION=dev
ENV APP_VERSION=$VERSION
EXPOSE 3000
CMD ["node", "server/index.mjs"]
