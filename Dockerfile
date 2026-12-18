FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
# El navegador llama a /api en el mismo dominio y Nginx lo reenvía al gateway (sin CORS y sin recompilar si cambia una IP)
ARG VITE_API_URL=/api
ENV VITE_API_URL=$VITE_API_URL
RUN npm run build

FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
# La imagen oficial de Nginx reemplaza ${VARIABLES} de las plantillas al arrancar (solo las definidas en el entorno)
COPY nginx.conf /etc/nginx/templates/default.conf.template
# Valores por defecto para Docker Compose; en AWS: docker run -e GATEWAY_URL=http://<IP privada del gateway>:8080
ENV GATEWAY_URL=http://gateway:8080 \
    NGINX_RESOLVER=127.0.0.11
EXPOSE 80
# Sin CMD propio: se usa el de la imagen base, que procesa las plantillas antes de iniciar Nginx
