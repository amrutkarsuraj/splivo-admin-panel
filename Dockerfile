# Splivo staff console (Next.js standalone server).
# Build from the repository root:  docker build -t splivo-admin .
FROM node:26-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build && rm -f .next/standalone/.env .next/standalone/.env.local .next/standalone/.env.production

FROM node:26-slim
WORKDIR /app
ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0
RUN useradd --system --uid 10001 splivo
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
USER splivo
EXPOSE 3000
CMD ["node", "server.js"]
