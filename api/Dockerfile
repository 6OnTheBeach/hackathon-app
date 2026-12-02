# Image de l'API : service api de compose.yaml.
# Contexte de build : la racine du dépôt (workspaces npm, un seul package-lock).
# Même base que le dev container et la CI : Node 24 sur Debian trixie.

# --- Étape 1 : compiler l'API et construire le front
FROM node:24-trixie AS build
WORKDIR /app
# Les package.json d'abord : la couche npm ci reste en cache tant qu'ils ne
# changent pas. Les deux workspaces partagent le même lock.
COPY package.json package-lock.json ./
COPY api/package.json api/
COPY web/package.json web/
# --ignore-scripts : le prepare racine (husky) n'a pas de dépôt git ici
RUN npm ci -w api -w web --ignore-scripts
COPY api api
RUN npm run build -w api
COPY web web
ARG VITE_FRONT=maquette
RUN npm run build -w web

# --- Étape 2 : l'image qui tourne, sans outils de dev ni sources TypeScript
# (ni celles du front, dont seul web/dist est copié)
FROM node:24-trixie
ENV NODE_ENV=production
WORKDIR /app
COPY package.json package-lock.json ./
COPY api/package.json api/
COPY web/package.json web/
RUN npm ci -w api --omit=dev --ignore-scripts && npm cache clean --force
# dist/ contient aussi les migrations (copiées par npm run build)
COPY --from=build /app/api/dist api/dist
# Le front construit (fichiers statiques), servi par l'API à la racine
COPY --from=build /app/web/dist web/dist
USER node
EXPOSE 3000
# Applique les migrations, puis écoute sur le port 3000
CMD ["node", "api/dist/server.js"]
