# คู่มือการเชื่อมต่อ Supabase Backend สำหรับ CarCare+

## ขั้นตอนที่ 1: สร้างโปรเจกต์ Supabase
1. เข้าไปที่ [Supabase Dashboard](https://supabase.com/dashboard) และสร้าง Project ใหม่
2. ไปที่ **SQL Editor** -> **New query**
3. คัดลอกคำสั่งทั้งหมดจากไฟล์ `supabase/schema.sql` มาวางแล้วกด **Run**

## ขั้นตอนที่ 2: ตั้งค่าสิทธิ์ Admin คนแรก
1. สมัครสมาชิกผ่านหน้าเว็บไซต์ (`/register`) หรือสร้างผู้ใช้ใน **Authentication -> Users**
2. เปิด **SQL Editor** แล้วรันคำสั่งนี้เพื่อเปลี่ยนสิทธิ์ผู้ใช้เป็น Admin (เปลี่ยนอีเมลให้ตรงกับบัญชีของคุณ):

```sql
update public.profiles
set role = 'admin'
where email = 'admin@yourshop.com';
```

## ขั้นตอนที่ 3: เชื่อมต่อ Environment Variables
1. คัดลอกไฟล์ `.env.example` เป็น `.env`
2. นำค่า **Project URL** และ **anon public key** จาก **Project Settings -> API** มาใส่ใน `.env`:

```env
VITE_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOi...
```

3. รีสตาร์ท `npm run dev` (ระบบจะเปลี่ยนจาก Demo Mode เป็น Supabase ออนไลน์อัตโนมัติ)
