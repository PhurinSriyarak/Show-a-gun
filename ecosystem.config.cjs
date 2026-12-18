// PM2: ใช้ตัวเสิร์ฟไฟล์ static ที่มากับ PM2 (ไม่ต้องติดตั้งอะไรเพิ่ม)
//   npm run build && pm2 start ecosystem.config.cjs
module.exports = {
  apps: [
    {
      name: 'show-a-gun',
      script: 'serve',
      env: {
        PM2_SERVE_PATH: './dist',
        PM2_SERVE_PORT: 3000,
        // รับเฉพาะในเครื่อง คนนอกต้องเข้าผ่าน Nginx เท่านั้น
        PM2_SERVE_HOST: '127.0.0.1',
      },
    },
  ],
};
