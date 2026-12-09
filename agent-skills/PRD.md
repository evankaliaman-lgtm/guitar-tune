# Product Requirements Document (PRD) — TuneBox (Offline Guitar Tuner)

- **Versi Dokumen:** 1.0 (MVP — Tuner Focus)
- **Target Platform:** Android Standalone (`.apk` via Capacitor) — **Tanpa Deploy Domain / Web Hosting**
- **Arsitektur Data:** 100% Offline-First (Local Storage / IndexedDB, tanpa backend & tanpa login)
- **Fokus Instrumen v1.0:** Gitar 6 Senar — Akustik (*Steel-String*) & Klasik (*Nylon*)

---

## 1. Latar Belakang & Masalah

Sebagian besar aplikasi tuner gitar di Play Store (seperti GuitarTuna) mengunci *alternate tuning* (seperti **C Standard**, **Drop D**, **Open C**, dan **Chromatic**) di balik langganan berbayar (*paywall*), menyisipkan iklan, atau mewajibkan koneksi internet.

**Solusi:** Membangun aplikasi tuner gitar Android mandiri (`.apk`) yang:
1. Gratis sepenuhnya dengan **semua preset tuning terbuka** sejak hari pertama.
2. Berjalan **100% offline** langsung dari perangkat keras mikrofon HP tanpa domain/server.
3. Ringan, respons cepat (latensi rendah), bebas iklan, dan bisa dikembangkan bertahap (modular) untuk fitur tambahan di masa depan.

---

## 2. Target Pengguna & Use Case Utama

- **Pengguna Utama:** Pemain gitar akustik dan klasik (pemula hingga menengah) yang sering berpindah-pindah *tuning* (misal dari *Standard E* ke *C Standard*, *Drop D*, atau *Open C* untuk *fingerstyle*).
- **Skenario Penggunaan:**
  - Menyetem cepat sebelum latihan di kamar/kos tanpa internet.
  - Berpindah dari stem standar ke stem rendah (*down-tuning*) dengan panduan visual arah putaran *peg* (kencangkan/kendurkan) yang jelas agar senar aman dari putus.
  - Menyetem secara manual dengan mendengarkan nada referensi (*tuning by ear*).

---

## 3. Ruang Lingkup Produk (Scope)

### 3.1 In-Scope (MVP v1.0 — Fokus Stem)
1. **Real-Time Pitch Detection Engine:** Menangkap suara senar lewat mikrofon HP dan menampilkan penyimpangan nada secara real-time.
2. **Mode Auto & Mode Manual:**
   - **Auto Mode (Default):** Otomatis mendeteksi senar terdekat dari preset aktif saat dipetik.
   - **Manual Mode:** Pengguna mengetuk salah satu senar pada visual *headstock* untuk mengunci target nada sekaligus memutar suara referensi (*reference tone*).
3. **Koleksi Preset Tuning Lengkap (100% Unlocked):**
   - Standard, Drop, Down-Tuning, Open Tuning, Chromatic, dan Custom Tuning Builder.
4. **Visual Headstock Interaktif (3+3 Acoustic):** Menunjukkan posisi senar 6 sampai 1, status senar yang sedang aktif, dan tanda centang hijau untuk senar yang sudah pas (*in-tune*).
5. **Feedback Audio & Haptik:** Suara *chime* lembut + getaran singkat (*haptic*) saat nada terkunci tepat di `0 cents` (stabil selama ≥ 400 ms).
6. **Pengaturan Tuner Esensial:**
   - Kalibrasi pitch referensi (`A4 = 440 Hz` default, rentang `415 Hz – 465 Hz`, termasuk preset `432 Hz` + tombol Reset).
   - *Pro Accuracy Mode* (tampilan detail `±1 cent` vs tampilan sederhana).
   - *Left-Handed Mode* (membalik posisi senar pada visual *headstock*).
   - Format penamaan nada (`C, D, E` vs Solfège `Do, Re, Mi`).
   - Toggle suara *In-Tune Chime* & *Haptic Feedback*.
   - Pengaturan *Noise Gate / Mic Sensitivity* (agar tetap akurat di ruangan agak bising atau untuk gitar klasik yang volumenya lebih lembut).

### 3.2 Out-of-Scope (Roadmap v1.1+ / Ide Pengembangan Lanjutan)
- **Mode Gitar Listrik:** Preset penguatan sensitivitas mikrofon (*High Gain Boost*) untuk petikan gitar listrik tanpa ampli & dukungan input *audio interface* / OTG.
- **Instrumen Tambahan:** Bass (4/5 senar), Ukulele, Gitar 7/12 senar.
- **Alat Latihan:** Metronome, Chord Library interaktif, Ear Trainer, dan Riwayat Sesi Stem.
- **Platform iOS:** Tidak termasuk di v1.0 karena keterbatasan *code signing* gratis Apple (limit 7 hari).

---

## 4. Spesifikasi Fungsional

### 4.1 Daftar Preset Tuning Bawaan (6 Senar: 6 → 1)

| Kategori | Nama Preset | Susunan Nada (Senar 6 → 1) | Frekuensi Target (Hz, A4=440) |
| :--- | :--- | :--- | :--- |
| **Standard** | Standard (E) | `E2 - A2 - D3 - G3 - B3 - E4` | `82.41 - 110.00 - 146.83 - 196.00 - 246.94 - 329.63` |
| **Drop** | Drop D | `D2 - A2 - D3 - G3 - B3 - E4` | `73.42 - 110.00 - 146.83 - 196.00 - 246.94 - 329.63` |
| **Drop** | Drop C# / Db | `C#2 - G#2 - C#3 - F#3 - A#3 - D#4` | `69.30 - 103.83 - 138.59 - 185.00 - 233.08 - 311.13` |
| **Drop** | Drop C | `C2 - G2 - C3 - F3 - A3 - D4` | `65.41 - 98.00 - 130.81 - 174.61 - 220.00 - 293.66` |
| **Down-Tune** | Half-Step Down (Eb) | `D#2 - G#2 - C#3 - F#3 - A#3 - D#4` | `77.78 - 103.83 - 138.59 - 185.00 - 233.08 - 311.13` |
| **Down-Tune** | Full-Step Down (D) | `D2 - G2 - C3 - F3 - A3 - D4` | `73.42 - 98.00 - 130.81 - 174.61 - 220.00 - 293.66` |
| **Down-Tune** | **C Standard** | `C2 - F2 - A#2 - D#3 - G3 - C4` | `65.41 - 87.31 - 116.54 - 155.56 - 196.00 - 261.63` |
| **Open / Fingerstyle** | **Open C** | `C2 - G2 - C3 - G3 - C4 - E4` | `65.41 - 98.00 - 130.81 - 196.00 - 261.63 - 329.63` |
| **Open / Fingerstyle** | Open D | `D2 - A2 - D3 - F#3 - A3 - D4` | `73.42 - 110.00 - 146.83 - 185.00 - 220.00 - 293.66` |
| **Open / Fingerstyle** | Open G | `D2 - G2 - D3 - G3 - B3 - D4` | `73.42 - 98.00 - 146.83 - 196.00 - 246.94 - 293.66` |
| **Open / Fingerstyle** | DADGAD | `D2 - A2 - D3 - G3 - A3 - D4` | `73.42 - 110.00 - 146.83 - 196.00 - 220.00 - 293.66` |
| **Bebas** | Chromatic Mode | Semua 12 nada kromatik (`C1 – B5`) | Deteksi otomatis nada terdekat tanpa terikat 6 senar |

### 4.2 Fitur Custom Tuning Builder
- Pengguna dapat membuat, menamai, mengedit, dan menghapus *tuning* kustom sendiri.
- Tiap senar (6 sampai 1) dapat dinaikkan/diturunkan per *semitone* (`±1`) dalam rentang aman gitar (`B1` hingga `G4`).
- Semua *custom tuning* dan preset terakhir yang dipakai disimpan otomatis ke `localStorage`.

### 4.3 Alur Interaksi Utama (User Flow)
1. **Launch App** → Langsung masuk ke layar utama **Tuner** (tanpa layar login/splash panjang).
2. **Permission Check** → Meminta izin mikrofon Android (`RECORD_AUDIO`). Jika ditolak, tampilkan kartu penjelasan ramah dengan tombol buka Pengaturan Aplikasi.
3. **Tuning Flow (Auto):**
   - Pengguna memetik satu senar → *Pitch Meter* aktif menampilkan posisi jarum/bola relatif terhadap garis tengah (`0 cents`).
   - Jika terlalu rendah (`< -5 cents`): indikator di kiri (`♭`), teks **"Terlalu Rendah — Kencangkan"**.
   - Jika terlalu tinggi (`> +5 cents`): indikator di kanan (`♯`), teks **"Terlalu Tinggi — Kendurkan"**.
   - Jika masuk zona aman (`-3` s.d. `+3 cents`, atau `±1 cent` pada Pro Mode) selama `400 ms`: indikator berubah **Hijau**, muncul ikon centang pada *peg* senar terkait, bunyi *chime* + getar singkat.
4. **Ganti Tuning:** Ketuk *pill* nama tuning di pojok kiri atas (misal `Standard ▾`) → *Bottom Sheet* terbuka menampilkan kategori preset + *Custom Tunings* + *Chromatic* → pilih preset → *headstock* langsung memperbarui label nada pada ke-6 *peg*.

---

## 5. Spesifikasi Teknis & Audio DSP

### 5.1 Tech Stack
- **UI Framework:** React 19 + TypeScript + Vite
- **Styling:** Tailwind CSS (konsisten dengan token di `DESIGN.md`)
- **Audio DSP:** Web Audio API (`AudioContext`, `AnalyserNode`, `OscillatorNode`) + `pitchy` (algoritma *McLeod Pitch Method*)
- **Mobile Packaging:** Capacitor (`@capacitor/core`, `@capacitor/android`, `@capacitor/haptics`)
- **Storage:** `localStorage` (preferensi pengguna, kalibrasi, preset terakhir, daftar *custom tuning*)

### 5.2 Pipeline Pemrosesan Audio
1. **Input Stream:** `navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } })` — ketiga filter suara *voice-call* Android **wajib dimatikan** agar harmoni dan *sustain* senar gitar tidak terpotong.
2. **Buffer & Windowing:** `AnalyserNode` dengan `fftSize = 4096` (cukup panjang untuk membaca nada rendah seperti `C2 = 65.41 Hz` dengan stabil di `sampleRate = 44100 / 48000 Hz`).
3. **Noise Gate (RMS Threshold):** Hitung *Root Mean Square* (RMS) sinyal. Abaikan frame jika `RMS < threshold` (default `0.01`, dapat diatur di Settings).
4. **Pitch Detection (`pitchy`):** Ambil `[frequency, clarity]` dari `PitchDetector.forFloat32Array(4096)`. Terima pembacaan hanya jika `clarity >= 0.85` dan `55 Hz <= frequency <= 1200 Hz`.
5. **Konversi Nada & Cents:**
   - Rumus MIDI Note: `midi = 12 * Math.log2(freq / refA4) + 69`
   - Selisih Cents dari target: `cents = 1200 * Math.log2(freq / targetFreq)`
6. **Visual Smoothing:** Terapkan *Exponential Moving Average (EMA)* atau *median filter* 3–5 frame terakhir pada nilai `cents` agar gerakan indikator halus di 60fps tanpa *jitter* liar.
7. **Reference Tone Generator (Manual Mode):** Sintesis nada petikan hangat menggunakan Web Audio API (`OscillatorNode` + *Lowpass Filter* + *ADSR Envelope* cepat) saat pengguna mengetuk tombol senar pada *headstock*.

### 5.3 Konfigurasi Wajib Capacitor Android
- **`capacitor.config.ts`:** Pastikan `server: { androidScheme: 'https' }` aktif agar WebView Android berjalan dalam *Secure Context* (syarat wajib agar `navigator.mediaDevices.getUserMedia` tersedia).
- **`AndroidManifest.xml`:** Tambahkan izin berikut:
  ```xml
  <uses-permission android:name="android.permission.RECORD_AUDIO" />
  <uses-permission android:name="android.permission.MODIFY_AUDIO_SETTINGS" />
  ```
- **Screen Wake Lock:** Menjaga layar tetap menyala selama halaman Tuner aktif agar pengguna tidak perlu menyentuh HP saat menyetem.

---

## 6. Kriteria Keberhasilan (Acceptance Criteria v1.0)

- [ ] File `.apk` dapat di-install dan dijalankan penuh secara *offline* (mode pesawat aktif) di perangkat Android.
- [ ] Deteksi nada stabil pada senar rendah (`C2` di `65.41 Hz`) maupun senar tinggi (`E4` di `329.63 Hz`) untuk gitar akustik dan klasik.
- [ ] Akurasi pembacaan minimal `±1 cent` saat diuji dengan generator frekuensi murni (`sine wave`).
- [ ] Perpindahan preset (*Standard → C Standard → Open C → Drop D*) instan tanpa delay dan langsung memperbarui label di *headstock*.
- [ ] Latensi visual indikator `< 60 ms` dengan animasi mulus tanpa patah-patah.
- [ ] *Custom tuning* dan pengaturan kalibrasi tetap tersimpan setelah aplikasi ditutup dan dibuka kembali.