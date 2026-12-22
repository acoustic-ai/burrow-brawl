FROM node:22-alpine
WORKDIR /app
COPY shared ./shared
COPY server ./server
COPY client-web ./client-web
ENV PORT=8080
EXPOSE 8080
CMD ["node", "server/server.mjs"]
