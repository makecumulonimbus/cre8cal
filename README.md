# Cre8Cal — AI Health & Calorie Tracker 🥑✨

เว็บแอปพลิเคชันดูแลสุขภาพและคำนวณแคลอรี่ด้วย AI ในโทน **Soft Pastel Companion** พร้อมมาสคอตประจำแอป **Chibi Avo** รองรับการใช้งานแบบ Responsive ทั้งบนมือถือและเดสก์ท็อป

---

## ✨ ฟีเจอร์หลัก

### 1. Promotional Landing Page (`/`)
- หน้าแรกโปรโมทแอปสไตล์ Glassmorphism + Soft Pastel Aurora
- แสดงตัวอย่างฟีเจอร์เด่นแบบ Bento Grid, มาสคอต **Chibi Avo** และปุ่มเข้าสู่หน้าล็อกอิน

### 2. ระบบเข้าสู่ระบบจริงด้วย Firebase Auth (`/login`)
- รองรับ **Email / Password** และ **Google Sign-In**
- ช่อง Input พร้อม **ปุ่มเคลียร์ (`✕`)**, **ปุ่มลูกตา (`👁️`)** แสดง/ซ่อนรหัสผ่าน และเช็กบ็อกซ์ **"จดจำฉัน"** (`browserLocalPersistence` / `browserSessionPersistence`)

### 3. Onboarding 3 ขั้นตอน + AI วิเคราะห์แผนส่วนตัว (`/onboarding`)
- ผู้ใช้ใหม่กรอกข้อมูลร่างกาย (น้ำหนัก ส่วนสูง อายุ ไขมัน รอบเอว) และเป้าหมายสุขภาพ
- **Google Gemini AI** วิเคราะห์แคลอรี่ Max/วัน, เป้าหมายโปรตีน-คาร์บ-ไขมัน, น้ำดื่ม, แผนออกกำลังกาย และสร้าง **กราฟคาดการณ์เส้นทางน้ำหนัก**
- บันทึกข้อมูลสัดส่วนเริ่มต้น (Day 1) ลง Firestore ให้อัตโนมัติ

### 4. หน้าหลักปฏิทินสุขภาพ (`/dashboard`)
- **ปฏิทินเป็นศูนย์กลาง**: แสดงเครื่องหมายถูก (`✓`) ในวันที่บันทึกครบ, แคลอรี่แต่ละวัน (สีฟ้า = อยู่ในเกณฑ์ / สีแดง = เกินเป้า) และสถิติ **Streak ต่อเนื่อง**
- คลิกเลือกวันที่ใดก็ได้เพื่อดูข้อมูลและกดทำรายการ (ทั้งวันนี้และกรอกย้อนหลัง)
- **วงแหวนแคลอรี่ (Calorie Ring)** + แถบสารอาหาร (โปรตีน/คาร์บ/ไขมัน) + เช็กลิสต์ **3 ภารกิจประจำวัน**
- ปุ่มลัดลอยมุมขวาล่าง (`+`) สำหรับถ่ายรูปอาหาร, ดื่มน้ำ +1 แก้ว, ออกกำลังกาย หรือชั่งน้ำหนักด่วน

### 5. บันทึกรายวัน & กรอกย้อนหลัง (`/daily`)
- **📸 ถ่ายรูปอาหารให้ AI คำนวณแคลอรี่**: อัปโหลด/ถ่ายรูปอาหาร → Gemini Vision ประมาณชื่อเมนู แคลอรี่ โปรตีน คาร์บ ไขมัน และคำแนะนำ พร้อมแจ้งเตือนเมื่อกินเกินเป้า
- **⚡ ตัวช่วยบันทึกไว**: Quick-Add เมนูไทย 1 คลิก + ปุ่ม **"คัดลอกมื้อเมื่อวาน"**
- **🏋️ ออกกำลังกาย**: บันทึกรูปแบบ จำนวนท่า เซ็ต/ระยะเวลา แคลอรี่เผาผลาญ, วันพักผ่อน และ Template ออกกำลังกาย 1 คลิก
- **💧 น้ำดื่ม, การนอน & ตัวจับเวลา IF**: ติดตามแก้วน้ำ, ชั่วโมง/คุณภาพการนอน, อารมณ์ และ **Intermittent Fasting Timer (14:10 / 16:8 / 18:6)**
- **✨ AI สรุปรายวัน**: สรุปคะแนนสุขภาพ (0–100), จุดเด่น, สิ่งที่ปรับปรุงได้ และคำแนะนำสำหรับวันพรุ่งนี้

### 6. สรุปผลประกอบการร่างกายรายเดือน (`/progress`)
- บันทึกน้ำหนัก ส่วนสูง เปอร์เซ็นต์ไขมัน กล้ามเนื้อ รอบเอว และคำนวณ **BMI** อัตโนมัติ (ใช้ Custom `PastelDatePicker`)
- กราฟ **AreaChart** แนวโน้มน้ำหนัก & ไขมัน และกราฟแท่งแคลอรี่รายวันเทียบเส้นเป้าหมาย **Max kcal**

### 7. ตั้งค่าเป้าหมาย TDEE & ระบบแจ้งเตือน (`/settings`)
- คำนวณ BMR / TDEE อัตโนมัติ ปรับ Max แคลอรี่และเป้าน้ำดื่มได้อิสระ
- ตั้งเวลาแจ้งเตือนบนเบราว์เซอร์ (Notification API) เตือนให้เข้ามากรอกข้อมูลทุกวัน

---

## 🛠️ Tech Stack

- **Framework**: Next.js 16 (App Router + Turbopack) + React 19 + TypeScript
- **Styling & Animation**: Tailwind CSS v4 + Framer Motion + Lucide React
- **Charts**: Recharts
- **Auth & Database**: Firebase Authentication + Cloud Firestore
- **AI**: Google Gemini API (`@google/genai` — `gemini-2.5-flash`)

---

## 🚀 วิธีติดตั้งและรันบนเครื่อง (Local Setup)

### 1. ติดตั้ง Dependencies
```bash
npm install
```

### 2. ตั้งค่า Environment Variables
คัดลอกไฟล์ `.env.local.example` เป็น `.env.local` แล้วใส่ค่าของคุณ:

```env
# Firebase Config (จาก Firebase Console -> Project Settings)
NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project.firebasestorage.app
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id

# Google Gemini API Key (จาก https://aistudio.google.com/apikey)
GEMINI_API_KEY=your_gemini_api_key
```

### 3. ตั้งค่า Firebase Console
1. เปิด **Authentication** → เปิดใช้งาน **Email/Password** และ **Google**
2. เปิด **Firestore Database** → ตั้งค่า Security Rules:
   ```js
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /users/{userId}/{document=**} {
         allow read, write: if request.auth != null && request.auth.uid == userId;
       }
       match /foodLibrary/{foodId} {
         allow read, write: if request.auth != null;
       }
     }
   }
   ```

### 4. รันเซิร์ฟเวอร์พัฒนา
```bash
npm run dev
```
เปิดเบราว์เซอร์ไปที่ [http://localhost:3000](http://localhost:3000)

---

## ☁️ การ Deploy (Production)

### แนะนำ: **Vercel (แผน Hobby ฟรี) + Firebase (แผน Spark ฟรี)**
1. Push โค้ดขึ้น GitHub และ Import โปรเจคเข้า [Vercel](https://vercel.com)
2. เพิ่ม Environment Variables ทั้ง 7 ตัวใน **Vercel → Settings → Environment Variables**
3. นำโดเมนที่ได้ (เช่น `cre8cal.vercel.app`) ไปเพิ่มใน **Firebase Console → Authentication → Settings → Authorized domains**

*(หรือ Deploy บน **Firebase App Hosting** โดยกำหนด `GEMINI_API_KEY` ผ่าน Secret Manager)*

---

## 🎨 Design System & Static Images

ดูรายละเอียดชุดสี, Typography และตำแหน่งเปลี่ยนรูปภาพ Static ทั้งหมดได้ที่ไฟล์ [`style.md`](./style.md)

---

Developed by **nuttapong.y**
