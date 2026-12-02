# Cre8Cal — UI Design System & Style Guide (`style.md`)

> โทนหลัก: **Soft Pastel Companion** (อบอุ่น สบายตา เป็นกันเอง เหมือนมีผู้ช่วยส่วนตัวคอยดูแลสุขภาพทุกวัน)  
> แรงบันดาลใจ: Sunlit Sky Blue + Periwinkle + Lavender + Warm Cream + 3D Cute Mascot + Soft Rounded Cards

---

## 1. Color Palette (ชุดสีหลัก)

| Token / Usage | Hex | Tailwind Class / CSS |
| :--- | :--- | :--- |
| **Page Background (Top Sky)** | `#E8F1FF` | `from-[#E8F1FF] via-[#F5F9FF] to-[#FFFFFF]` |
| **Page Surface (Base)** | `#F6F9FF` | `bg-[#F6F9FF]` |
| **Pure Card Surface** | `#FFFFFF` | `bg-white` |
| **Primary Brand (Periwinkle Blue)** | `#4B7BF5` | `text-[#4B7BF5]` / `bg-[#4B7BF5]` |
| **Primary Hover / Deep** | `#3563E9` | `hover:bg-[#3563E9]` |
| **Primary Soft Tint** | `#DCEAFF` | `bg-[#DCEAFF]` |
| **Text Heading (Deep Navy)** | `#1E293B` | `text-slate-800` |
| **Text Body (Soft Slate)** | `#475569` | `text-slate-600` |
| **Text Muted** | `#64748B` | `text-slate-500` |
| **Notification Badge (Soft Coral)** | `#F87171` | `bg-rose-400` |
| **Success / Checkmark (Soft Mint)** | `#22C58B` | `text-[#22C58B]` / `bg-[#E6FAF2]` |

### Pastel Category Card Tints (การ์ดหมวดหมู่ 4–5 สีพาสเทล)
ใช้สำหรับ Quick-Access Cards, KPI Cards และแถบหมวดหมู่:
- **Sky Blue (อาหาร / แคลอรี่)**: Card `bg-[#F1F6FF]` • Icon Box `bg-[#DCEAFF] text-[#4B7BF5]` • Pill `bg-[#E5F0FF] text-[#3B68D8]`
- **Lavender (AI โค้ช / การนอน / IF)**: Card `bg-[#F6F2FF]` • Icon Box `bg-[#EAE1FF] text-[#7C5CFC]` • Pill `bg-[#EFE8FF] text-[#6B4CE6]`
- **Warm Cream (ออกกำลังกาย / พลังงาน)**: Card `bg-[#FDF8EE]` • Icon Box `bg-[#F7E8CC] text-[#B87D28]` • Pill `bg-[#F9EFE0] text-[#9A641A]`
- **Soft Mint (เช็กอินครบ ✓ / น้ำดื่ม)**: Card `bg-[#EFFBF5]` • Icon Box `bg-[#D7F5E5] text-[#159A6E]` • Pill `bg-[#E1F7EC] text-[#0F825C]`
- **Soft Rose (เตือนแคลเกินเป้า)**: Card `bg-[#FFF3F5]` • Icon Box `bg-[#FFE0E6] text-[#E15B78]` • Pill `bg-[#FFE7EC] text-[#C94160]`

---

## 2. Typography (ตัวอักษร)

- **Font Family**: `Prompt` (Google Fonts — Thai + Latin, น้ำหนัก `400`, `500`, `600`, `700`)
- **Greeting / Hero Title**: `text-2xl sm:text-3xl font-bold text-slate-800 tracking-tight` + ใส่ไอคอนหัวใจ `♡` หรือดาว `✨` โทนม่วง/ฟ้าอ่อน
- **Section Heading**: `text-lg font-bold text-slate-800` (เช่น `รายการของฉัน`, `สำหรับคุณ`, `ปฏิทินสุขภาพ`)
- **Card Title**: `text-sm font-bold text-slate-800 leading-snug`
- **Muted / Helper**: `text-xs text-slate-500`

---

## 3. Shape, Elevation & Glass Rules

- **Card Radius**: `rounded-[24px]` (`1.5rem`) สำหรับการ์ดทั่วไป และ `rounded-[28px]` สำหรับ Hero / Banner Card
- **Pill Radius**: `rounded-full` สำหรับ Search bar, Tag แจ้งเตือน, ปุ่ม Filter และ Speech Bubble
- **Soft Pastel Shadow**:
  - `.pastel-card`: `background: rgba(255, 255, 255, 0.88); backdrop-filter: blur(16px); border: 1px solid rgba(255, 255, 255, 0.95); box-shadow: 0 10px 30px -10px rgba(75, 123, 245, 0.10), 0 2px 6px rgba(15, 23, 42, 0.03);`
  - `.pastel-pill`: `background: #FFFFFF; box-shadow: 0 8px 24px -6px rgba(75, 123, 245, 0.12); border: 1px solid rgba(226, 236, 255, 0.9);`
- **ห้ามใช้สีดำทึบเข้ม (`bg-slate-950`) เป็นพื้นหลัก**: เปลี่ยนส่วนที่เป็น Dark card เดิมให้เป็นโทน **Sky-Periwinkle Gradient** (`from-[#4B7BF5] to-[#6FA0FF]`) หรือ **Soft White/Pastel Card** เพื่อให้ภาพรวมสว่าง ละมุน สบายตาทั้งแอป

---

## 4. Iconic UI Patterns (องค์ประกอบเด่นของโทนนี้)

1. **Sunlit Hero Greeting Header (หน้า `/dashboard` และ `/`)**:
   - พื้นหลังภาพแสงเช้าโทนฟ้าอ่อนไล่จางลงพื้นขาว
   - มุมซ้ายบน: ชื่อแบรนด์ `VitalSync ✨` + คำทักทาย `สวัสดีคุณ ... ♡` + ข้อความอบอุ่น + ป้ายแคปซูลสีฟ้าอ่อน (`bg-[#D8E9FF]/90 text-[#2E5AAC]`)
   - มุมขวาบน: ปุ่มกระดิ่งแจ้งเตือนวงกลมสีขาวโปร่ง + จุดแจ้งเตือนสีคอรัล
   - ด้านขวา: รูปมาสคอต 3D พร้อม **Speech Bubble สีขาวมน** (`จำให้ เตือนให้ ดูแลสุขภาพให้เสมอนะ ♡`)
2. **Floating White Pill Quick-Bar**:
   - แถบสีขาวมน `rounded-full` คั่นระหว่าง Hero กับเนื้อหา (ใช้เป็น Quick Action / ค้นหาเมนูอาหารหรือกระโดดไปบันทึกทันที)
3. **Pastel Category Grid ("รายการของฉัน")**:
   - การ์ดแนวตั้ง 4 ใบสีพาสเทลต่างกัน (ฟ้า / ม่วง / ครีม / มิ้นต์) มีกล่องไอคอนมุมบนซ้าย ชื่อหมวดหมู่ และแคปซูลจำนวนรายการด้านล่าง
4. **Horizontal Promo / Highlight Cards ("สำหรับคุณ")**:
   - การ์ดแบนเนอร์โค้งมน `rounded-[26px]` ใส่รูปภาพ Static สวยๆ + ป้ายข้อความภาษาไทยอ่านง่าย

---

## 5. Static Image Slots (ตำแหน่งรูป Static ที่เว้นไว้ให้เปลี่ยนรูปเองได้)

คุณสามารถนำรูปภาพของตัวเอง (PNG/JPG/WebP) มาวางทับไฟล์ด้านล่างในโฟลเดอร์ `public/images/` ได้ทันทีโดยไม่ต้องแก้โค้ด:

| ไฟล์ใน `public/images/` | จุดที่แสดงผล | สัดส่วน / ขนาดแนะนำ | หมายเหตุ |
| :--- | :--- | :--- | :--- |
| **`chibi-avo.jpg`** | มาสคอต **3D Chibi Avo** ประจำแอป Cre8Cal หน้า `/` (Landing), `/login`, `/dashboard` และแท็บ AI สรุปรายวัน | `1:1` (`512×512px` ขึ้นไป) | เจนด้วย AI เรียบร้อยแล้ว สามารถเปลี่ยนรูปทับได้ทุกเมื่อ |
| **`hero-wellness.jpg`** | การ์ดสแกนอาหาร AI ในหน้า `/` และหน้า `/daily` | `16:9` (`1200×675px`) | ภาพอาหารคลีน/จานสุขภาพโทนสว่าง |
| **`ai-coach.jpg`** | ไอคอน/อวาตาร์ AI Coach ในหน้า `/`, `/dashboard`, `/daily` | `1:1` (`512×512px`) | รูปมาสคอตหรือ 3D AI Orb โทนฟ้าพาสเทล |
| **`fitness-banner.jpg`** | แบนเนอร์ "สำหรับคุณ" หน้า `/` และ Hero หน้า `/progress` | `16:9` (`1200×675px`) | ภาพบรรยากาศออกกำลังกาย/ดูแลตัวเองโทนสว่าง |

> **ทิปสำหรับเปลี่ยนรูป Static**: แค่เซฟรูปใหม่ทับชื่อไฟล์เดิมใน `d:\project\health-tracker\public\images\` แล้วรีเฟรชหน้าเว็บ รูปจะเปลี่ยนทันทีทุกจุดที่ใช้ครับ!
