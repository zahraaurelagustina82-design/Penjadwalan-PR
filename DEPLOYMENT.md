# 🚀 Panduan Deployment – Study Planner

## Langkah 1 – Siapkan Google Spreadsheet

1. Buka [Google Sheets](https://sheets.google.com) → buat spreadsheet baru
2. Beri nama spreadsheet bebas, misal: **"Study Planner DB"**
3. Sheet pertama akan otomatis dibuat oleh Apps Script (nama: `Tugas`)

---

## Langkah 2 – Deploy Google Apps Script

1. Buka [script.google.com](https://script.google.com) → **New Project**
2. Hapus kode default, paste seluruh isi `Code.gs`
3. Klik **Save** (Ctrl+S), beri nama project bebas
4. Klik menu **Extensions → Apps Script** (jika dari Sheets, klik **Tools → Script editor**)

> **Penting:** Buka script dari dalam Spreadsheet agar `getActiveSpreadsheet()` terhubung otomatis.
> Caranya: Di Spreadsheet → **Extensions → Apps Script**

5. Klik **Deploy → New deployment**
6. Pilih type: **Web app**
7. Isi konfigurasi:
   - Description: `Study Planner v1`
   - Execute as: **Me**
   - Who has access: **Anyone** ← wajib agar bisa diakses dari browser
8. Klik **Deploy** → izinkan akses jika diminta
9. **Salin URL Web App** yang muncul (bentuknya: `https://script.google.com/macros/s/XXXX/exec`)

---

## Langkah 3 – Hubungkan ke Website

1. Buka file `app.js`
2. Ganti baris pertama:
   ```js
   const APPS_SCRIPT_URL = "GANTI_DENGAN_URL_APPS_SCRIPT_KAMU";
   ```
   Menjadi URL yang kamu salin tadi, contoh:
   ```js
   const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbxXXXXXXXX/exec";
   ```
3. Simpan file

---

## Langkah 4 – Jalankan Website

Buka `index.html` langsung di browser, atau host di:
- **GitHub Pages** (gratis, drag & drop file)
- **Netlify** (gratis, drag & drop folder)
- **Vercel** (gratis)

---

## ⚠️ Catatan Penting

| Hal | Penjelasan |
|-----|-----------|
| CORS | Apps Script otomatis handle CORS untuk GET/POST |
| Re-deploy | Setiap ubah kode `.gs`, harus **New Deployment** (bukan edit existing) |
| URL berubah | Jika deploy ulang, URL baru → update `app.js` |
| Akses | Pastikan "Who has access" = **Anyone**, bukan "Anyone with Google account" |

---

## 🧪 Testing Cepat

Setelah deploy, test doGet langsung di browser:
```
https://script.google.com/macros/s/XXXX/exec?action=get
```
Harusnya muncul: `{"status":"success","data":[]}`
