FROM node:22-bookworm-slim AS build
WORKDIR /app

ARG EXPO_PUBLIC_BASE_PATH=/m
ENV EXPO_PUBLIC_BASE_PATH=${EXPO_PUBLIC_BASE_PATH}
ENV CI=1
ENV EXPO_NO_TELEMETRY=1

COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run pwa:icons
RUN npx expo export -p web
RUN node scripts/patch-dist-base.mjs dist

FROM nginx:1.27-alpine
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80