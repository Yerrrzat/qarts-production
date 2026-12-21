FROM node:24-slim
ENV NODE_ENV=production DATA_DIR=/data CONTENT_DIR=/content HOST=0.0.0.0 PORT=3000
WORKDIR /app
COPY package.json package-lock.json ./
# готовые файлы SQLite уже в пакете, сборка из исходников не нужна
RUN npm ci --omit=dev --ignore-scripts --no-fund --no-audit && mkdir /data && chown node:node /data
COPY *.js ./
COPY logic ./logic
USER node
VOLUME /data
HEALTHCHECK --interval=5s --timeout=5s --start-period=10s CMD ["node", "-e", "fetch('http://127.0.0.1:3000/api/health').then(r => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "main.js"]
