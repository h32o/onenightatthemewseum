# Bun : sert le build Vite et le matchmaking (WebSocket) sur le même port
FROM oven/bun:1-alpine

WORKDIR /app

COPY OneNightAtTheMewseum/package*.json ./
RUN bun install

COPY OneNightAtTheMewseum/ ./
RUN bun run build

EXPOSE 3000
CMD ["bun", "server/index.ts"]
