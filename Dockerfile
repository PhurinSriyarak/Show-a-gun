# ขั้นที่ 1: build เว็บด้วย Node
FROM node:22-alpine AS build
WORKDIR /app
# คัดลอกรายการแพ็กเกจก่อน เพื่อให้ Docker จำชั้นนี้ไว้ ครั้งต่อไปไม่ต้องลงใหม่
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# ขั้นที่ 2: เหลือแค่ Nginx กับไฟล์ที่ build แล้ว
FROM nginx:alpine
COPY deploy/nginx/container.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO /dev/null http://127.0.0.1/ || exit 1
