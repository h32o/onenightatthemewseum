# Image NodeJS légère
FROM node:20-alpine

WORKDIR /app

# Le projet Vite se trouve dans le sous-dossier OneNightAtTheMewseum/
# Installer les dépendances en premier pour profiter du cache Docker
COPY OneNightAtTheMewseum/package*.json ./
RUN npm ci

# Copier le reste du projet puis builder le site Vite
COPY OneNightAtTheMewseum/ ./
RUN npm run build

# Servir le build (dist/) sur toutes les interfaces
# Port 3000 : aligné sur docker-compose.yml (label traefik loadbalancer.server.port=3000)
EXPOSE 3000
CMD ["npx", "vite", "preview", "--host", "0.0.0.0", "--port", "3000"]
