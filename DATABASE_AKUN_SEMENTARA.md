# Database Akun Sementara — TerasBantu (Mode Demo Sintetis RT 07 / RW 04)

> **Catatan:** Seluruh akun, alamat, dan nomor telepon di bawah ini adalah **100% data sintetis** (`is_synthetic = true`) untuk pengujian prototype interaktif TerasBantu. Sumber data didefinisikan pada `terasbantu-mobile/src/core/seed.ts` dan disimpan sementara di `localStorage` browser (`terasbantu_temp_auth_db_v2`) sehingga akun baru yang didaftarkan melalui layar **1C (Daftar Akun)** juga ikut tersimpan sampai Anda menekan **Reset DB Demo**.

---

## 1. Daftar Lengkap Akun Login (Semua Role)

Kata sandi bawaan seluruh akun sementara: **`123456`**

| No | Peran (`role`) | Nama Lengkap | Email | Kata Sandi | Wilayah | Status Verifikasi | Layar / Skenario Uji |
| :-: | :--- | :--- | :--- | :---: | :---: | :--- | :--- |
| 1 | `resident` (Warga Lansia) | **Ibu Sari** | `sari@terasbantu.id` | `123456` | RT 07 / RW 04 | Aktif (tertaut ke Andi) | **Screen A** — Kirim bantuan $\le 3$ ketuk, TTS baca ulang, guard Apotek, darurat 112, lacak tugas Apotek aktif |
| 2 | `resident` (Warga Lansia) | **Ibu Rukmini** | `rukmini@terasbantu.id` | `123456` | RT 07 / RW 04 | Aktif | **Screen A** — Memiliki 1 tugas Belanja harian terbuka & 1 tugas tinjauan 24 jam |
| 3 | `resident` (Warga Tanpa Ponsel) | **Pak Darto** | `darto@terasbantu.id` | `123456` | RT 07 / RW 04 | Aktif (mode dibantu RT) | **Screen A** — Memiliki 1 tugas Urusan ringan yang sudah dieskalasi (17 mnt belum diambil) |
| 4 | `caregiver` (Pendamping / Keluarga) | **Andi Pratama** | `andi@terasbantu.id` | `123456` | RT 07 / RW 04 | Aktif (ditautkan RT ke Ibu Sari) | **Screen A (Mode Pendamping)** — Ajukan atas nama Ibu Sari, catatan non-medis, tombol **Kabari Ibu Sari (Telepon / WA)** |
| 5 | `volunteer` (Relawan Terverifikasi 1) | **Rina Kusuma** | `rina@terasbantu.id` | `123456` | RT 07 / RW 04 (Karang Taruna) | Terverifikasi RT 07 | **Screen B** — Daftar tugas buta RW 04 (0 PII) + memegang 1 tugas Apotek aktif (`FLAG_SECURE` ON, struk diblokir) |
| 6 | `volunteer` (Relawan Terverifikasi 2) | **Budi Santoso** | `budi@terasbantu.id` | `123456` | RT 06 / RW 04 (Linmas RW 04) | Terverifikasi RT 07 | **Screen B** — Tes ambil tugas terbuka, tes klaim bersamaan (Atomic Lock `T05`), & tes cabut PII saat lepas tugas |
| 7 | `rt_officer` (Pengurus RT) | **Pak Hendra** | `hendra@terasbantu.id` | `123456` | RT 07 / RW 04 | Aktif (Ketua RT 07) | **Screen C** — Antrean pengecualian (*Perlu Tindakan*), verifikasi relawan tatap muka (*Kelola Warga*), tautkan pendamping, ubah batas tunai RT, & *Bantu Ajukan* |
| 8 | `volunteer` (Belum Diverifikasi) | **Dimas Saputra** | `dimas@terasbantu.id` | `123456` | RT 07 / RW 04 | **Menunggu verifikasi RT 07** | **Screen 1E (Verifikasi Akun)** — Uji alur menunggu verifikasi & tes blokir RLS relawan belum terverifikasi (`T03`) |
| 9 | `volunteer` (Lintas RW) | **Siti Rahma** | `siti@terasbantu.id` | `123456` | RT 02 / **RW 05** (Kader RW 05) | Terverifikasi RW 05 | **Screen B (Tes Isolasi Lintas RW)** — Melihat **0 tugas** dari RW 04 sesuai kebijakan RLS `T02` |

---

## 2. Data Privat Warga Sintetis (`resident_private`)

Data berikut hanya terbuka untuk warga pemilik, pendamping yang ditautkan RT, Ketua RT 07, atau **1 relawan yang sedang memegang tugas aktif (`status = 'claimed'`)**:

| Resident ID | Nama Lengkap | Alamat Sintetis | Telepon Sintetis | Pendamping Tertaut | Punya Smartphone |
| :--- | :--- | :--- | :--- | :--- | :---: |
| `prof-sari-rt07` | Ibu Sari Widyastuti | Jl. Melati No. 14, RT 07 / RW 04 (Pagar Hijau) | `0812-0000-0714` | Andi Pratama (`andi@terasbantu.id`) | Ya |
| `prof-darto-rt07` | Pak Darto Suherman | Gg. Kenanga No. 5, RT 07 / RW 04 (Dekat Pos Ronda) | `0812-0000-0705` | *(Belum ditautkan — dibantu RT)* | Tidak |
| `prof-rukmini-rt07` | Ibu Rukmini Hasan | Jl. Melati No. 22, RT 07 / RW 04 (Sebelah Mushola) | `0812-0000-0722` | *(Belum ditautkan)* | Ya |

---

## 3. Data Tugas Bawaan (`tasks`) Saat Awal Demo

| Task ID | Jenis Bantuan | Warga | Penanggung Jawab | Status Awal | Kegunaan Demo |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `task-open-grocery-01` | Belanja harian (`today_10_12`) | Ibu Rukmini | *(Belum ada)* | `open` | Siap diklaim oleh Rina / Budi di Screen B atau diuji **Klaim Bersamaan (T05)** |
| `task-claimed-pharmacy-02` | Ambil obat apotek (`asap`) | Ibu Sari (diajukan Andi) | Rina Kusuma | `claimed` | Demonstrasi **`FLAG_SECURE`**, buka PII sementara, & blokir catatan/foto struk Apotek (`T07`) |
| `task-escalated-urgent-03` | Urusan ringan (`asap`) | Pak Darto (dibantu RT) | *(Belum ada — 17 mnt)* | `escalated` | Langsung muncul di tab **Perlu Tindakan** Pak Hendra (*Tugaskan relawan* / *Saya tangani*) |
| `task-review-24h-04` | Belanja harian | Ibu Rukmini | Budi Santoso | `rt_review` | Sudah diantar >24 jam tanpa konfirmasi; muncul di **Perlu Tindakan** Pak Hendra (*Telepon & catat hasil*) |
| `task-confirmed-history-05` | Belanja harian | Ibu Sari | Budi Santoso | `confirmed` | Contoh riwayat selesai + struk belanja sintetis di layar **Riwayat & Privasi (UU PDP)** |

---

## 4. Alur Uji Cepat Menggunakan Database Sementara

1. **Login Manual (1A → 1B):**
   Buka http://localhost:5173/ → tunggu Splash Screen (1A) atau ketuk layar → masukkan salah satu email di atas dengan sandi `123456` → klik **Masuk**.
2. **Daftar Akun Baru & Verifikasi RT Live (1C → 1D → 1E → Screen C):**
   * Klik **Daftar** di layar 1B → buat akun baru (misalnya `bambang@terasbantu.id`) → pilih peran **Relawan** di layar 1D → akan masuk ke layar **1E (Verifikasi Akun)**.
   * Klik **Kembali ke Beranda**, lalu login sebagai **Pak Hendra (`hendra@terasbantu.id` / `123456`)** → buka tab **Kelola Warga** → aktifkan toggle verifikasi untuk akun baru Anda (atau untuk `Dimas Saputra`).
   * Keluar dan login kembali dengan akun tersebut → sekarang akun langsung terverifikasi dan bisa mengambil tugas di **Screen B**!
3. **Reset Database Sementara:**
   Klik tombol **Reset DB Demo** di panel kanan *TerasBantu Studio* (desktop) atau melalui menu dropdown `TerasBantu ⌄` di pojok kiri atas (HP) untuk mengembalikan seluruh data ke kondisi awal.
