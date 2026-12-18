# Deploy ขึ้นเซิร์ฟเวอร์ด้วย Nginx + PM2 หรือ Docker

```
ผู้ใช้ ──> Nginx ตัวหลัก (พอร์ต 80/443) ──┬──> PM2    127.0.0.1:3000
                                          └──> Docker 127.0.0.1:8080
```

Nginx ตัวหลักรับคนจากข้างนอก แล้วส่งต่อให้แอปข้างใน แอปจะรันด้วย PM2 หรือ Docker ก็ได้
เปิดพร้อมกันทั้งคู่ได้เพราะใช้คนละพอร์ต แล้วเลือกว่าจะส่งคนไปทางไหนที่ไฟล์ Nginx

คำสั่งด้านล่างสำหรับ Ubuntu/Debian

## 0. เอาโค้ดลงเซิร์ฟเวอร์

```bash
sudo apt update && sudo apt install -y git nginx
git clone -b loadout-builder https://github.com/PhurinSriyarak/Show-a-gun.git
cd Show-a-gun
```

## แบบ A: PM2

ต้องมี Node.js 20.19 ขึ้นไป หรือ 22.12 ขึ้นไป (เช็กด้วย `node -v`)

```bash
npm ci                              # ลงแพ็กเกจตาม package-lock.json
npm run build                       # ได้โฟลเดอร์ dist/
sudo npm install -g pm2
pm2 start ecosystem.config.cjs
curl -I http://127.0.0.1:3000       # ต้องได้ 200
```

ให้เปิดเองหลังรีบูตเครื่อง:

```bash
pm2 save
pm2 startup                         # จะพิมพ์คำสั่งมาให้ 1 บรรทัด คัดลอกไปรันต่อ
```

คำสั่งที่ใช้บ่อย: `pm2 status`, `pm2 logs show-a-gun`, `pm2 restart show-a-gun`

> เว็บนี้เป็นไฟล์ static Nginx เสิร์ฟจาก `dist/` ตรง ๆ ก็ได้ ที่ใช้ PM2 ตรงนี้เพื่อฝึกรูปแบบ
> reverse proxy ซึ่งใช้เหมือนกันกับแอปที่มี backend จริง

## แบบ B: Docker

ต้องมี Docker และ Docker Compose แต่ไม่ต้องลง Node บนเซิร์ฟเวอร์ เพราะ build ในคอนเทนเนอร์

```bash
docker compose up -d --build
docker compose ps                   # รอจนขึ้น healthy
curl -I http://127.0.0.1:8080       # ต้องได้ 200
```

คำสั่งที่ใช้บ่อย: `docker compose logs -f`, `docker compose restart`, `docker compose down`

## ตั้ง Nginx ตัวหลัก

```bash
sudo cp deploy/nginx/show-a-gun.conf /etc/nginx/sites-available/show-a-gun
sudo nano /etc/nginx/sites-available/show-a-gun
```

แก้ 2 จุด

1. `server_name` เป็นโดเมนหรือ IP ของเซิร์ฟเวอร์
2. ใน `upstream` เปิดบรรทัดที่ต้องการ: `3000` คือ PM2, `8080` คือ Docker

```bash
sudo ln -s /etc/nginx/sites-available/show-a-gun /etc/nginx/sites-enabled/
sudo nginx -t                       # ตรวจไฟล์ก่อนเสมอ
sudo systemctl reload nginx
```

ถ้าใช้ไฟร์วอลล์ ufw: `sudo ufw allow OpenSSH && sudo ufw allow 'Nginx Full'`
ไม่ต้องเปิดพอร์ต 3000 กับ 8080 เพราะรับเฉพาะในเครื่อง

## ทำ HTTPS (ต้องมีโดเมนที่ชี้มาที่เซิร์ฟเวอร์แล้ว)

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d โดเมนของคุณ
```

ปุ่มคัดลอกลิงก์ในเว็บใช้ได้เฉพาะบน HTTPS หรือ localhost ถ้าเป็น HTTP ให้เลือกข้อความแล้วคัดลอกเอง

## อัปเดตเวอร์ชันใหม่

```bash
git pull
npm ci && npm run build             # แบบ PM2: ไม่ต้อง restart เพราะอ่านไฟล์จาก dist/
docker compose up -d --build        # แบบ Docker
```

## เจอปัญหา

| อาการ | ดูที่ |
| --- | --- |
| `502 Bad Gateway` | แอปไม่ได้รัน หรือพอร์ตใน `upstream` ไม่ตรง ลอง `curl -I http://127.0.0.1:3000` หรือ `:8080` |
| เห็นหน้า "Welcome to nginx" | `server_name` ไม่ตรงกับที่พิมพ์ในเบราว์เซอร์ |
| PM2 ขึ้น online แต่ได้ `404` | ยังไม่ได้ `npm run build` หรือสั่ง `pm2 start` จากนอกโฟลเดอร์โปรเจค |
| `port is already allocated` | มีโปรแกรมอื่นใช้พอร์ตอยู่ เปลี่ยนเลข `8080` ใน `docker-compose.yml` และใน `upstream` |
| build แล้วเครื่องค้างหรือขึ้น `Killed` | แรมไม่พอ เพิ่ม swap หรือ build ที่เครื่องตัวเองแล้วส่ง `dist/` ขึ้นไป |
| log ของ Nginx | `sudo tail -f /var/log/nginx/error.log` |
