# RIFT BASTION: Siege of the Nexus

## 2D Top-Down Sci-Fi Arcade Shooter

**RIFT BASTION: Siege of the Nexus** adalah game 2D Top-Down Arcade Shooter bergaya retro-futuristik militer yang dikembangkan menggunakan teknologi web standar, yaitu **HTML5 Canvas 2D, CSS3, dan Vanilla JavaScript**, tanpa ketergantungan pada library maupun framework eksternal.

Pemain berperan sebagai prajurit lapis baja elit yang ditugaskan mempertahankan reaktor utama **Nexus Core** di sektor barat sambil menghancurkan pangkalan-pangkalan musuh di sektor timur yang terus mengirimkan gelombang penyerbuan (*Raid Phase*).

Game ini dapat dimainkan langsung melalui browser tanpa perlu melakukan instalasi maupun konfigurasi tambahan.

## 🌐 Live Demo

**Mainkan RIFT BASTION secara langsung melalui browser:**

🔗 **https://rift-bastion.vercel.app/**

| Informasi | Keterangan |
|---|---|
| Nama Game | RIFT BASTION: Siege of the Nexus |
| Genre | 2D Top-Down Arcade Shooter |
| Platform | Web Browser |
| Rendering | HTML5 Canvas 2D |
| Bahasa Pemrograman | JavaScript |
| Styling | CSS3 |
| Deployment | Vercel |
| Status | Online |

> **Catatan:** Game dapat diakses melalui browser desktop modern. Tidak diperlukan proses instalasi untuk memainkan versi online.

---

## 🎮 Fitur Utama

### 1. Rendering HTML5 Canvas Berkecepatan Tinggi

- Sistem rendering berbasis *fixed timestep* (60 FPS) dengan akumulator waktu untuk stabilitas fisika.
- Efek pencahayaan neon prosedural, *glow & bloom imitation* dengan *additive blending* (`lighter`).
- *Screen shake* dinamis, *dash energy trails*, *muzzle flash*, partikel hancur, dan *floating combat text*.

### 2. Sistem Tempur & Tiga Senjata Taktis

- **Pulse Blaster**: Senjata penembak beruntun berfrekuensi tinggi (6 tembakan/detik, 10 damage).
- **Scatter Burst**: Senjata shotgun sebaran plasma dengan 5 proyektil (1.6 tembakan/detik, 6 damage/peluru).
- **Rail Lancer**: Meriam laser penetrasi berkecepatan tinggi yang dapat menembus 2 sasaran sekaligus (0.8 tembakan/detik, 45 damage).
- **Heat & Overheat Mechanic**: Penggunaan senjata secara terus-menerus akan meningkatkan panas. Ketika mencapai 100%, sistem senjata terkunci selama 1.6 detik.

### 3. Mekanik Gerakan & Dash Taktis

- Kontrol pergerakan responsif menggunakan WASD / Arrow Keys.
- *Dash* berkecepatan tinggi (1170 px/s).
- Mengonsumsi 35 stamina.
- Memberikan *invulnerability frame* selama 0.18 detik.
- Dilengkapi efek *energy trail*.

### 4. Sistem AI Musuh Cerdas (Finite State Machine)

- 6 status AI: `PATROL`, `ALERT`, `CHASE`, `ATTACK`, `RETREAT`, dan `RAID`.
- *Line of Sight (LOS)* menggunakan algoritma raymarching untuk mendeteksi penghalang dinding arena.
- *Alarm Chaining*: Musuh yang terpicu menyebarkan sinyal bahaya ke sekutu terdekat dalam radius 220 px.
- *Steering & Separation*: Algoritma boid separation agar musuh tidak bertumpuk.

**Empat kelas musuh:**

| Musuh | Deskripsi |
|---|---|
| Guard | Robot patroli lapis baja dengan meriam ganda. |
| Skirmisher | Unit drone gesit dengan kecepatan tinggi. |
| Sniper | Unit penembak jarak jauh dengan laser bidik (*telegraph sight*) sebelum menembak. |
| Brute | Robot raksasa dengan armor tebal dan serangan tubrukan jarak dekat. |

### 5. Sistem Pangkalan & Energi (Base Assault)

- **Nexus Core**: Reaktor pusat pemain dengan 300 HP awal.
- **Outpost (O)**: Pangkalan pertahanan musuh dengan 300 HP.
- **Barracks (B)**: Pabrik perakitan yang memunculkan Skirmisher secara berkala dengan 420 HP.
- **Generator (G)**: Pembangkit medan gaya yang memberikan perlindungan reduksi damage sebesar 30% kepada pangkalan kawan dalam radius 260 px.

Menghancurkan Generator akan mengaktifkan mode **Overclock**, yaitu tembakan bebas panas selama 6 detik.

### 6. Nexus Forge & Progresi Level

- Shard dijatuhkan saat menghancurkan musuh dan pangkalan.
- Shard memiliki sistem magnetik yang menariknya mendekati pemain dalam radius 70 px.
- Setelah membersihkan seluruh pangkalan di suatu sektor, pemain dapat mengakses **Nexus Forge** untuk membeli upgrade.

**Daftar upgrade:**

| Upgrade | Efek |
|---|---|
| Nano-Armor | +25 Max HP Pemain |
| Cryo Sink | +8/detik pendinginan senjata |
| Core Shielding | +80 HP Nexus |
| Servo Boost | +6/detik regenerasi stamina |

Tersedia 4 level sektor dengan peta dan penempatan pangkalan prosedural berbasis *seed*.

### 7. Adaptive Difficulty Director

- Memantau metrik performa pemain, termasuk akurasi tembakan, rasio damage yang diterima, dan *kill-rate*.
- Menyesuaikan laju kemunculan gelombang musuh secara dinamis.
- Menjaga keseimbangan tingkat kesulitan permainan.

**Pilihan tingkat kesulitan:**
- Easy
- Normal
- Hard
- Insane

### 8. Sintesis Audio Prosedural (Web Audio API)

- Seluruh efek suara seperti tembakan, ledakan, dash, overheat, alarm raid, pickup shard, upgrade, dan interaksi UI disintesis secara dinamis.
- Tidak memerlukan file audio eksternal.
- Pengaturan volume Master, SFX, dan Music.
- Tersedia tombol Mute untuk menonaktifkan audio.

---

## 📁 Struktur Direktori Proyek

```text
rift-bastion/
│
├── index.html
│
├── css/
│   ├── style.css
│   ├── menu.css
│   ├── game.css
│   └── ui.css
│
├── js/
│   ├── config.js
│   ├── audio.js
│   ├── collision.js
│   ├── world.js
│   ├── effects.js
│   ├── weapons.js
│   ├── player.js
│   ├── ai.js
│   ├── bases.js
│   ├── enemies.js
│   ├── renderer.js
│   ├── ui.js
│   ├── input.js
│   ├── game.js
│   └── main.js
│
├── assets/
│   ├── characters/
│   ├── enemies/
│   ├── buildings/
│   ├── weapons/
│   ├── environment/
│   └── icons/
│
└── README.md
```

---

## 🕹️ Panduan Kontrol

| Aksi | Tombol / Input |
|---|---|
| Pergerakan Karakter | `W`, `A`, `S`, `D` atau `Arrow Keys` |
| Membidik | Gerakan Mouse Cursor |
| Menembak | Klik Kiri Mouse atau `Spasi` |
| Tactical Dash | `Shift` Kiri/Kanan atau `F` |
| Ganti Senjata | `1` (Pulse), `2` (Scatter), `3` (Rail) |
| Jeda (Pause) | `esc` |
| Mulai Ulang (Restart) | `R` |
| Debug Overlay Mode | `F3` |

**Debug Overlay Mode** menampilkan informasi internal permainan, seperti radius aggro, leash, dan status FSM AI musuh.

---

## 🚀 Cara Menjalankan Game

Game dapat dijalankan secara lokal maupun melalui versi online yang telah di-deploy.

### Opsi 1: Memainkan Versi Online (Rekomendasi)

Tidak diperlukan instalasi maupun konfigurasi tambahan.

1. Buka browser seperti Google Chrome, Microsoft Edge, atau Mozilla Firefox.
2. Kunjungi alamat berikut:

   https://rift-bastion.vercel.app/

3. Tunggu hingga halaman utama game selesai dimuat.
4. Mulai permainan melalui menu utama.

### Opsi 2: Menggunakan Live Server di Visual Studio Code

1. Buka folder `rift-bastion` menggunakan Visual Studio Code.
2. Pastikan ekstensi **Live Server** oleh Ritwick Dey telah terpasang.
3. Klik kanan pada file `index.html`.
4. Pilih **Open with Live Server**.
5. Game akan terbuka secara otomatis di browser.

Contoh alamat lokal:

```text
http://127.0.0.1:5500/index.html
```

### Opsi 3: Menggunakan Python HTTP Server

Jika Python telah terpasang pada komputer:

1. Buka terminal (PowerShell / Command Prompt).
2. Masuk ke direktori proyek `rift-bastion`.
3. Jalankan perintah berikut:

```bash
python -m http.server 8000
```

4. Buka browser dan akses:

```text
http://localhost:8000
```

---

## ☁️ Deployment & Hosting

Game **RIFT BASTION: Siege of the Nexus** telah dipublikasikan secara online menggunakan platform **Vercel**.

Vercel digunakan untuk menyediakan akses permainan melalui browser sehingga pengguna tidak perlu mengunduh atau menginstal aplikasi secara manual.

**Informasi deployment:**

| Komponen | Keterangan |
|---|---|
| Hosting Platform | Vercel |
| Deployment Type | Web Application |
| Production URL | https://rift-bastion.vercel.app/ |
| Access | Public |
| Platform | Web Browser |

**Keuntungan deployment:**

- Game dapat diakses secara online melalui URL publik.
- Tidak memerlukan instalasi aplikasi pada perangkat pengguna.
- Mempermudah proses demonstrasi dan pengujian game.
- Memungkinkan game dibagikan kepada pengguna lain melalui tautan.

---

## 🧪 Validasi Pengujian Game

Game telah melalui pengujian berdasarkan sembilan skenario pengujian berikut:

| ID | Skenario Pengujian | Hasil yang Diharapkan |
|---|---|---|
| T1 | Inisialisasi & Menu | Menu utama berfungsi, pemilihan kesulitan bekerja, dan tata letak responsif. |
| T2 | Pergerakan & Dash | Pergerakan halus, dash mengonsumsi 35 stamina, dan memberikan kekebalan sementara. |
| T3 | Senjata & Overheat | Tiga tipe senjata berfungsi dengan laju dan sebaran berbeda serta mekanisme overheat berjalan. |
| T4 | AI & FSM | Patroli musuh, reaksi Line of Sight, penyebaran alarm 220 px, serangan Brute, dan laser Sniper berfungsi. |
| T5 | Pangkalan & Generator | Pangkalan dapat dihancurkan, Generator memberikan shield 30%, dan Barracks memproduksi bala bantuan. |
| T6 | Sistem Shard & Forge | Shard dapat dikumpulkan dan upgrade dapat dibeli setelah sektor selesai. |
| T7 | Gelombang Raid | Penyerbuan berkala mengincar Nexus Core dengan peringatan suara dan visual. |
| T8 | Progresi & Kondisi Menang/Kalah | Pergantian sektor level 1–4, Game Over, Victory, dan penilaian peringkat S/A/B/C berfungsi. |
| T9 | Debug & Audio | Mode F3 menampilkan informasi internal AI serta pengaturan volume dan Mute berfungsi. |

**Status pengujian berdasarkan hasil pengujian proyek:**

- [x] T1 - Inisialisasi & Menu
- [x] T2 - Pergerakan & Dash
- [x] T3 - Senjata & Overheat
- [x] T4 - AI & FSM
- [x] T5 - Pangkalan & Generator
- [x] T6 - Sistem Shard & Forge
- [x] T7 - Gelombang Raid
- [x] T8 - Progresi & Kondisi Menang/Kalah
- [x] T9 - Debug & Audio

---

## 💻 Teknologi yang Digunakan

| Teknologi | Kegunaan |
|---|---|
| HTML5 | Struktur halaman permainan |
| HTML5 Canvas 2D | Rendering grafis dan animasi permainan |
| CSS3 | Styling, layout, dan antarmuka pengguna |
| Vanilla JavaScript | Logika permainan, AI, mekanik, dan game loop |
| Web Audio API | Sintesis efek suara secara prosedural |
| SVG | Aset karakter, musuh, bangunan, senjata, dan ikon |
| Vercel | Hosting dan deployment aplikasi web |

---

## 🎯 Tujuan Pengembangan

Pengembangan RIFT BASTION bertujuan untuk menghasilkan game berbasis web yang mengimplementasikan berbagai konsep pemrograman dan pengembangan game, meliputi:

1. Implementasi rendering grafis menggunakan HTML5 Canvas.
2. Penerapan sistem fisika dan deteksi tabrakan.
3. Implementasi Artificial Intelligence menggunakan Finite State Machine.
4. Penerapan sistem navigasi, Line of Sight, dan perilaku musuh.
5. Pengembangan mekanik permainan seperti combat, dash, upgrade, dan progression.
6. Implementasi audio prosedural menggunakan Web Audio API.
7. Pengujian fungsionalitas dan mekanik permainan.
8. Deployment aplikasi berbasis web menggunakan Vercel.

---

## 📌 Akses Game

<https://rift-bastion.vercel.app/>

**RIFT BASTION: Siege of the Nexus**

*Defend the Core. Destroy the Rift. Survive the Siege.*


