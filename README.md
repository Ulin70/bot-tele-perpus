# 🏛️ Bot Perpustakaan Telegram — Node.js + Excel

Sistem Information Retrieval berbasis **TF-IDF + Cosine Similarity**
menggunakan **Node.js** dan dataset **Excel (.xlsx)**.

---

## 📁 Struktur File

```
library_bot_node/
├── bot.js           ← kode utama bot Telegram
├── tfidf.js         ← modul TF-IDF + Cosine Similarity
├── excelLoader.js   ← pembaca file Excel
├── books.xlsx       ← dataset buku (bisa diedit di Excel)
├── package.json
└── README.md
```

---

## ⚙️ Cara Setup

kloning : "https://github.com/Ulin70/bot-tele-perpus.git"

### 1. Buat Bot Telegram
1. Buka Telegram → cari **@BotFather**
2. Kirim `/newbot` → ikuti instruksi
3. Salin **TOKEN** yang diberikan

### 2. Pasang Token
Buka `bot.js`, ganti baris:
```js
const BOT_TOKEN = "8620907281:AAFY5XilTC0VuWkqMALm7C-n9-eYnbLFWR8";
```
dengan token aslimu:
```js
const BOT_TOKEN = "1234567890:AAFxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx";
```

### 3. Install Dependensi
```bash
npm install
```

### 4. Jalankan Bot
```bash
node bot.js
```

---

## 🤖 Fitur Bot

| Perintah        | Fungsi                               |
|-----------------|--------------------------------------|
| `/start`        | Pesan selamat datang                 |
| `/help`         | Panduan penggunaan                   |
| `/list`         | Lihat semua buku                     |
| `/kategori`     | Filter buku per kategori (tombol)    |
| *(teks bebas)*  | Pencarian TF-IDF otomatis            |

---

## 📊 Menambah/Edit Data Buku

Cukup buka `books.xlsx` di **Microsoft Excel** atau **Google Sheets**,
tambah baris baru dengan format kolom:

| ID | Judul | Pengarang | Tahun | Kategori | Deskripsi |
|----|-------|-----------|-------|----------|-----------|
| 16 | Judul Baru | Pengarang | 2024 | Teknologi | Deskripsi lengkap buku... |

Simpan, lalu restart bot.

---

## 🔬 Cara Kerja TF-IDF

### TF — Term Frequency
```
TF(t, d) = kemunculan(t, d) / total_kata(d)
```

### IDF — Inverse Document Frequency
```
IDF(t) = log((N+1) / (DF(t)+1)) + 1
```

### TF-IDF Score
```
TF-IDF(t, d) = TF(t, d) × IDF(t)
```

### Cosine Similarity
```
sim(Q, D) = (Q · D) / (|Q| × |D|)
```

---

## 🛠️ Teknologi

| Komponen | Detail |
|----------|--------|
| Runtime  | Node.js 18+ |
| Bot API  | node-telegram-bot-api |
| Excel    | xlsx (SheetJS) |
| IR       | TF-IDF dari scratch (tanpa library eksternal) |
