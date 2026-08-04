# Render / production Dockerfile for AgroVision Express + Prisma API
# Dashboard settings (Root Directory = backend):
#   Dockerfile Path   = Dockerfile
#   Health Check Path = /api/health
FROM node:22-alpine AS deps
WORKDIR /app
RUN apk add --no-cache libc6-compat openssl
COPY package.json package-lock.json ./
RUN npm ci

FROM node:22-alpine AS builder
WORKDIR /app
RUN apk add --no-cache libc6-compat openssl
COPY --from=deps /app/node_modules ./node_modules
COPY package.json package-lock.json tsconfig.json ./
COPY prisma ./prisma
COPY src ./src
RUN npx prisma generate
RUN npm run build
RUN npm prune --omit=dev

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV HOST=0.0.0.0
RUN apk add --no-cache libc6-compat openssl \
  && addgroup -S nodejs \
  && adduser -S api -G nodejs \
  && mkdir -p /app/uploads/tmp \
  && chown -R api:nodejs /app
COPY --from=builder --chown=api:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=api:nodejs /app/dist ./dist
COPY --from=builder --chown=api:nodejs /app/prisma ./prisma
COPY --from=builder --chown=api:nodejs /app/package.json ./
USER api
EXPOSE 4000
# Render injects PORT. Migrations run on boot before the API listens.
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/server.js"]
