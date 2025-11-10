FROM node:20-bullseye-slim AS deps
WORKDIR /app
COPY package.json package-lock.json* pnpm-lock.yaml* yarn.lock* ./
RUN if [ -f package-lock.json ]; then npm ci; else npm i --production=false; fi
COPY prisma ./prisma
RUN npx prisma generate
COPY tsconfig.json ./tsconfig.json
COPY src ./src
RUN npm run build

FROM node:20-bullseye-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
# Hint Prisma to download engines for debian-openssl-1.1.x
ENV PRISMA_CLI_BINARY_TARGETS=debian-openssl-1.1.x
ENV PRISMA_CLIENT_ENGINE_TYPE=library
# Ensure OpenSSL and timezone data are available for Prisma and local time handling
RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates libssl1.1 tzdata \
  && rm -rf /var/lib/apt/lists/*
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/dist ./dist
COPY --from=deps /app/prisma ./prisma
COPY docker-entrypoint.sh ./docker-entrypoint.sh
EXPOSE 3000
ENTRYPOINT ["sh", "/app/docker-entrypoint.sh"]
