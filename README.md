# RIFT BASTION: Siege of the Nexus
## 2D Top-Down Sci-Fi Arcade Shooter

**RIFT BASTION: Siege of the Nexus** adalah game 2D Top-Down Arcade Shooter bergaya retro-futuristik militer yang dibangun menggunakan teknologi web standar (**HTML5 Canvas 2D, CSS3, dan Vanilla JavaScript**) tanpa ketergantungan pada library atau framework eksternal.

Pemain berperan sebagai prajurit lapis baja elit yang ditugaskan mempertahankan reaktor utama **Nexus Core** di sektor barat sambil menghancurkan pangkalan-pangkalan musuh di sektor timur yang terus mengirimkan gelombang penyerbuan (*Raid Phase*).

---

## 🎮\ Fitur Utama

1. **Rendering HTML5 Canvas Berkecepatan Tinggi**:
   - Sistem rendering berbasis *fixed timestep* (60 FPS) dengan akumulator waktu untuk stabilitas fisika.
   - Efek pencahayaan neon prosedural, *glow & bloom imitation* dengan *additive blending* (`lighter`).
   - *Screen shake* dinamis, *dash energy trails*, *muzzle flash*, partikel hancur, dan *floating combat text*.

2. **Sistem Tempur & Tiga Senjata Taktis**:
   - **Pulse Blaster**: Senjata penembak beruntun berfrekuensi tinggi (6 tembakan/detik, 10 damage).
   - **Scatter Burst**: Senjata shotgun sebaran plasma 5 proyektil (1.6 tembakan/detik, 6 damage/peluru).
   - **Rail Lancer**: Meriam laser penetrasi berkecepatan tinggi yang dapat menembus 2 sasaran sekaligus (0.8 tembakan/detik, 45 damage).
   - **Mekanik Heat & Overheat**: Penggunaan senjata terus menerus akan menaikkan panas. Saat mencapai 100%, sistem senjata terkunci selama 1.6 detik.

3. **Mekanik Gerakan & Dash Taktis**:
   - Kontrol pergerakan responsif WASD / Arrow Keys.
   - *Dash* berkecepatan tinggi (1170 px/s) menggunakan stamina (35 stamina) dengan *invulnerability frame* singkat (0.18s) dan *energy trail*.

4. **Sistem AI Musuh Cerdas (Finite State Machine)**:
   - 6 Status AI: `PATROL`, `ALERT`, `CHASE`, `ATTACK`, `RETREAT`, `RAID`.
   - *Line of Sight (LOS)* dengan algoritma raymarching menembus/terhalang dinding arena.
   - *Alarm Chaining*: Musuh yang terpicu menyebarkan sinyal bahaya ke sekutu terdekat dalam radius 220 px.
   - *Steering & Separation*: Algoritma boid separation agar musuh tidak bertumpuk.
   - 4 Kelas Musuh:
     - **Guard**: Robot patroli lapis baja dengan meriam ganda.
     - **Skirmisher**: Unit drone gesit berkecepatan tinggi.
     - **Sniper**: Unit penembak jarak jauh dengan laser bidik (*telegraph sight*) sebelum menembak.
     - **Brute**: Robot raksasa dengan armor tebal dan serangan tubrukan jarak dekat.

5. **Sistem Pangkalan & Energi (Base Assault)**:
   - **Nexus Core**: Reaktor pusat pemain (300 HP awal).
   - **Outpost (O)**: Pangkalan pertahanan musuh (300 HP).
   - **Barracks (B)**: Pabrik perakitan yang memunculkan Skirmisher secara berkala (420 HP).
   - **Generator (G)**: Pembangkit medan gaya yang memberikan perisai reduksi damage 30% ke pangkalan kawan dalam radius 260 px. Menghancurkannya mengaktifkan mode *Overclock* (tembakan bebas panas selama 6 detik).

6. **Nexus Forge & Progresi Level**:
   - Shard dijatuhkan saat menghancurkan musuh dan pangkalan, memiliki sistem magnetik mendekati pemain (radius 70 px).
   - Setelah membersihkan semua pangkalan di suatu sektor, pemain mengakses **Nexus Forge** untuk membeli upgrade:
     - *Nano-Armor*: +25 Max HP Pemain.
     - *Cryo Sink*: +8/detik pendinginan senjata.
     - *Core Shielding*: +80 HP Nexus.
     - *Servo Boost*: +6/detik regenerasi stamina.
   - 4 Level sektor dengan peta dan penempatan pangkalan prosedural berbasis *seed*.

7. **Adaptive Difficulty Director**:
   - Memantau metrik performa pemain (akurasi tembakan, rasio damage diterima, dan *kill-rate*).
   - Menyesuaikan laju kemunculan gelombang musuh secara dinamis agar permainan tetap menantang dan adil.
   - 4 Pilihan Kesulitan: *Easy, Normal, Hard, Insane*.

8. **Sintesis Audio Prosedural (Web Audio API)**:
   - Seluruh efek suara (tembakan, ledakan, dash, overheat, alarm raid, pickup shard, upgrade, UI) disintesis secara dinamis tanpa ketergantungan file audio eksternal.
   - Pengaturan volume (Master, SFX, Music) dan tombol Mute.

---

##  Struktur Direktori Proyek

```
rift-bastion/
│
├── index.html                   # Halaman utama game
│
├── css/
│   ├── style.css                # Variabel tema, layout dasar, modal
│   ├── menu.css                 # Tampilan menu utama & pengaturan
│   ├── game.css                 # Tampilan pause, forge, dan layar debrief
│   └── ui.css                   # Tampilan HUD gameplay, status bar, minimap
│
├── js/
│   ├── config.js                # Seluruh parameter balancing & konfigurasi
│   ├── audio.js                 # Generator efek suara Web Audio API
│   ├── collision.js             # Deteksi tabrakan & Line of Sight
│   ├── world.js                 # Pembangkit dinding & pangkalan prosedural
│   ├── effects.js               # Sistem partikel (object pooling) & teks melayang
│   ├── weapons.js               # Mekanik senjata, proyektil, dan damage
│   ├── player.js                # Logika karakter, stamina, dash, dan pergerakan
│   ├── ai.js                    # Finite State Machine & steering AI musuh
│   ├── bases.js                 # Logika Nexus, pangkalan musuh, dan shield
│   ├── enemies.js               # Manajemen daftar musuh & gelombang raid
│   ├── renderer.js              # Pipeline rendering grafis Canvas 2D
│   ├── ui.js                    # Pengendali antarmuka & interaksi DOM
│   ├── input.js                 # Penanganan keyboard & mouse pointer
│   ├── game.js                  # Alur game loop, state machine, dan Director
│   └── main.js                  # Titik masuk aplikasi & adaptasi layar
│
├── assets/                      # Aset vektor game lokal
│   ├── characters/              # SVG karakter utama
│   ├── enemies/                 # SVG Guard, Skirmisher, Sniper, Brute
│   ├── buildings/               # SVG Nexus Core, Outpost, Barracks, Generator
│   ├── weapons/                 # SVG Pulse Blaster, Scatter Burst, Rail Lancer
│   ├── environment/             # SVG elemen dinding
│   └── icons/                   # SVG icon shard & upgrade
│
└── README.md                    # Dokumentasi lengkap proyek
```

---

## 🕹️ Panduan Kontrol

| Aksi | Tombol / Input |
|---|---|
| **Pergerakan Karakter** | `W`, `A`, `S`, `D` atau `Tombol Panah` |
| **Membidik** | Gerakan Mouse Cursor |
| **Menembak** | `Klik Kiri Mouse` atau `Spasi` |
| **Taktikal Dash** | `Shift` (Kiri/Kanan) atau `F` |
| **Ganti Senjata** | `1` (Pulse), `2` (Scatter), `3` (Rail) |
| **Jeda (Pause)** | `P` |
| **Mulai Ulang (Restart)** | `R` |
| **Debug Overlay Mode** | `F3` (Menampilkan radius aggro, leash, dan status FSM AI) |

---

## 🚀 Cara Menjalankan Game

Game ini dirancang untuk dijalankan secara langsung di browser modern:

### Opsi 1: Menggunakan Live Server di Visual Studio Code (Rekomendasi)
1. Buka folder `Project Akhir` atau folder `rift-bastion` di **Visual Studio Code**.
2. Pastikan ekstensi **Live Server** (oleh Ritwick Dey) sudah terpasang di VS Code.
3. Klik kanan pada file `rift-bastion/index.html` lalu pilih **"Open with Live Server"**.
4. Game akan terbuka secara otomatis di browser default Anda (misalnya `http://127.0.0.1:5500/rift-bastion/index.html`).

### Opsi 2: Menggunakan Python HTTP Server
Jika Anda memiliki Python terpasang di komputer:
1. Buka terminal (PowerShell / Command Prompt) di folder `rift-bastion`.
2. Jalankan perintah:
   ```bash
   python -m http.server 8000
   ```
3. Buka browser dan arahkan ke alamat `http://localhost:8000`.

---

##  Validasi Pengujian Game

Game ini telah memenuhi seluruh skenario pengujian:
- [x] **T1 (Inisialisasi & Menu)**: Menu utama berfungsi, pemilihan kesulitan bekerja, tata letak responsif.
- [x] **T2 (Pergerakan & Dash)**: Pergerakan halus dengan akselerasi, dash mengonsumsi 35 stamina dan memberikan kekebalan sementara.
- [x] **T3 (Senjata & Overheat)**: Tiga tipe senjata dengan laju dan sebaran berbeda; overheat terjadi saat panas mencapai 100 dan mengunci senjata selama 1.6 detik.
- [x] **T4 (AI & FSM)**: Patroli musuh, reaksi Line of Sight, penyebaran alarm 220px, serangan jarak dekat Brute, dan laser telegraf Sniper.
- [x] **T5 (Pangkalan & Generator)**: Pangkalan dapat dihancurkan, Generator memproyeksikan shield proteksi 30%, Barracks memproduksi bala bantuan.
- [x] **T6 (Sistem Shard & Forge)**: Pengambilan shard dengan daya tarik magnetik, pembelian upgrade di Nexus Forge setelah level selesai.
- [x] **T7 (Gelombang Raid)**: Penyerbuan berkala mengincar Nexus Core dengan peringatan suara & visual.
- [x] **T8 (Progresi & Kondisi Menang/Kalah)**: Pergantian sektor level 1 hingga 4, Game Over saat Nexus/Pemain tumbang, dan layar Kemenangan (Victory) dengan penilaian peringkat S/A/B/C.
- [x] **T9 (Debug & Audio)**: Mode F3 menampilkan informasi status internal AI; pengaturan volume dan tombol bisu audio bekerja sempurna tanpa error console.
