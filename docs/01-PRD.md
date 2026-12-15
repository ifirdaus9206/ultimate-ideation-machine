# Product Requirements Document (PRD) — Ultimate Ideation Machine (UIM)

**Versi:** 1.0  
**Tarikh:** 15 Disember 2026  
**Status:** Draf Spesifikasi Awal  
**Bahasa Utama Produk:** Bahasa Melayu & Inggeris (Dwibahasa / Configurable)

---

## 1. Ringkasan Eksekutif

**Ultimate Ideation Machine (UIM)** ialah platform orkestrasi ejen AI berstruktur yang menukarkan **masalah sebenar** kepada **peluang perniagaan yang disahkan, prototaip MVP, dan pelan pelaksanaan berasaskan bukti**.

Berbeza dengan penjana idea AI biasa yang hanya menghasilkan teks kreatif tanpa asas pasaran, UIM menguatkuasakan **10 lapisan pemprosesan berurutan** serta **Gelung Pembelajaran Terkawal (Controlled Improvement Loop)** yang memerlukan bukti terukur dan kelulusan manusia (*Human-in-the-Loop*) sebelum perubahan berisiko diterbitkan.

---

## 2. Pernyataan Masalah

Pengasas solo (*indie hackers*), pasukan produk, dan usahawan PKS sering menghadapi 4 kegagalan utama:
1. **Membina produk tanpa permintaan sebenar** — terus menulis kod tanpa menyemak bukti pasaran.
2. **Analisis pesaing yang cetek** — terlepas rungutan pelanggan sebenar di Google Play, G2, atau Reddit.
3. **Pemilihan idea secara emosi** — tiada sistem pemarkahan objektif untuk membandingkan idea.
4. **Pengubahsuaian produk secara semberono** — mengubah strategi atau kod tanpa hipotesis dan pengukuran kesan.

---

## 3. Pengguna Sasaran (Personas)

| Persona | Profil | Matlamat Utama dengan UIM |
| --- | --- | --- |
| **Pengasas Solo / Indie Hacker** | Pembangun individu dengan masa & bajet terhad | Mengenal pasti masalah bernilai tinggi, mengesahkan kesanggupan membayar, dan menjana spesifikasi MVP dalam beberapa hari. |
| **Pengurus Produk (PM)** | Pasukan produk syarikat pemula / PKS | Mendokumentasikan kajian pasaran, menyusun skor keutamaan idea, dan mengurus eksperimen pengesahan. |
| **Agensi / Venture Builder** | Pasukan yang membina banyak produk untuk klien | Menyeragamkan proses *ideation-to-launch* dengan jejak audit (*audit trail*) dan kelulusan berkala. |

---

## 4. Skop Produk

### 4.1 Skop MVP (Fasa 1)
- **Pengurusan Projek & Intake:** Borang berstruktur untuk memasukkan masalah, segmen pengguna, bajet, kekangan masa, dan sasaran hasil.
- **Orkestrasi 10 Lapisan Ejen:** Pelaksanaan langkah demi langkah (dengan keupayaan semakan, suntingan, dan kelulusan manusia pada setiap pintu semakan/*gate*).
- **Modul Kajian Pasaran (4 Sumber):** Sokongan input berstruktur & pengumpulan data daripada Google Trends, Google Play, G2, dan Reddit (automatik melalui API/search + sokongan import manual untuk sumber berhad).
- **Sistem Pemarkahan Idea 100 Mata:** Pengiraan automatik berdasarkan 6 kriteria berwajaran beserta justifikasi bukti dan status cadangan (**Lulus / Semak Semula / Gugur**).
- **Penjana Blueprint & Struktur MVP:** Menjana dokumen seni bina, struktur fail, dan kod permulaan (*starter boilerplate*) yang boleh dieksport.
- **Gelung Pembelajaran Terkawal:** Rekod hipotesis, keputusan ujian sebenar, perbandingan sasaran vs aktual, dan aliran kelulusan sebelum perubahan diterima.
- **Eksport Laporan:** Eksport keseluruhan pelan projek ke Markdown / JSON.

### 4.2 Luar Skop MVP (Fasa 2 & Seterusnya)
- Auto-deploy kod secara terus ke pengeluaran tanpa semakan pembangun.
- Integrasi terus dengan gerbang pembayaran sebenar untuk halaman pendaratan (*landing page*) pengesahan secara automatik.
- Kolaborasi berbilang pengguna masa nyata (*real-time multiplayer editing*).
- Penalaan halus (*fine-tuning*) model AI khusus untuk setiap organisasi.

---

## 5. Aliran Pengguna (User Journey)

```mermaid
flowchart LR
    A[1. Problem Intake] --> B[2. Market Research]
    B --> C[3. Idea Generator]
    C --> D[4. Idea Evaluator<br/>Skor 100 Mata]
    D -->|Skor < 60: Gugur/Ulang| C
    D -->|Skor >= 60 + Lulus| E[5. Solution Architect]
    E --> F[6. MVP Generator]
    F --> G[7. Testing Agent]
    G --> H[8. Business Validation]
    H --> I[9. Deployment Planner]
    I --> J[10. Performance Review]
    J --> K[Improvement Loop<br/>Hipotesis -> Ujian -> Kelulusan]
    K -.->|Perubahan Diluluskan| E
```

---

## 6. Keperluan Fungsian Utama (Functional Requirements)

### FR-01: Papan Pemuka Projek & Status Lapisan
- Pengguna boleh mencipta projek baharu dan melihat kemajuan merentasi Lapisan 1 hingga 10.
- Setiap lapisan mempunyai status: `PENDING`, `RUNNING`, `AWAITING_APPROVAL`, `APPROVED`, `REJECTED`, `FAILED`.

### FR-02: Penyelidikan Pasaran 4 Sumber (Bahagian 9)
Lapisan 2 (**Market Research Agent**) mesti mengumpul dan menormalisasikan bukti daripada 4 sumber:
1. **Google Trends:** Trend minat carian (12 bulan / 5 tahun), arah aliran (meningkat/stabil/menurun), dan kata kunci berkaitan.
2. **Google Play:** Senarai aplikasi pesaing, purata rating, dan ekstraksi ulasan negatif (1–3 bintang) mengikut kategori: fungsi diminta, masalah UX, isu harga, sokongan tempatan/bahasa, prestasi/kehilangan data.
3. **G2:** Pesaing B2B/SaaS sedia ada, segmen harga, kelemahan utama yang dilaporkan pengguna, dan bukti kesediaan pasaran membayar.
4. **Reddit:** Perbincangan pengguna menggunakan corak carian (*"I wish there was an app for..."*, *"What software do you use for..."*, *"The biggest problem with..."*, *"Looking for an alternative to..."*) yang ditandakan sebagai **petunjuk hipotesis** (bukan bukti muktamad pasaran).

### FR-03: Sistem Pemarkahan Idea Berangka (Bahagian 10)
Lapisan 4 (**Idea Evaluator Agent**) menilai setiap idea dengan jumlah **100 mata**:

| # | Kriteria | Wajaran | Skala Penilaian (0 – Maksimum) |
| :-: | --- | :-: | --- |
| 1 | **Kekuatan masalah pelanggan** | **20** | 0–5: Masalah ringan/jarang; 6–12: Menyusahkan tetapi ada alternatif mudah; 13–20: Masalah kritikal, kerap berlaku, menyebabkan kerugian masa/wang nyata. |
| 2 | **Bukti permintaan** | **20** | 0–5: Tiada bukti carian/perbincangan; 6–12: Minat carian sederhana atau aduan terpencil; 13–20: Trend carian kukuh + banyak rungutan berulang di Google Play/G2/Reddit. |
| 3 | **Kesanggupan membayar** | **20** | 0–5: Pengguna jangka percuma; 6–12: Ada pesaing berbayar tetapi harga rendah; 13–20: Pasaran B2B/prosumer aktif membayar pesaing sedia ada & sanggup bertukar. |
| 4 | **Tahap persaingan & ruang pembezaan** | **15** | 0–4: Pasaran tepu tanpa jurang jelas; 5–10: Ada pesaing besar tetapi jurang niche/tempatan wujud; 11–15: Jurang ketara (UX, bahasa tempatan, harga, atau automasi khusus). |
| 5 | **Kebolehlaksanaan pembangunan** | **15** | 0–4: Memerlukan R&D berat/lesen sukar; 5–10: Boleh dibina dalam 2–3 bulan; 11–15: MVP boleh dibina dalam 2–6 minggu dengan teknologi standard dan bajet pengguna. |
| 6 | **Potensi pengekalan pelanggan (Retention)** | **10** | 0–3: Guna sekali sahaja (*one-off*); 4–7: Penggunaan bulanan/berkala; 8–10: Terbenam dalam aliran kerja harian/mingguan dengan kos pertukaran (*switching cost*) tinggi. |
| | **JUMLAH** | **100** | |

**Ambang Keputusan (Decision Thresholds):**
- **80 – 100:** *Strong Go* — Layak terus ke Solution Architect.
- **65 – 79:** *Conditional Go* — Layak diteruskan dengan syarat menguji risiko utama dalam Lapisan 8.
- **50 – 64:** *Iterate / Pivot* — Perlu penajaman niche atau model perniagaan sebelum diteruskan.
- **< 50:** *Kill / Archive* — Tidak disyorkan untuk dibina buat masa ini.

### FR-04: Gelung Pembelajaran Terkawal (Controlled Improvement Loop)
- Sistem **dilarang** mengubah kod pengeluaran atau strategi aktif secara automatik.
- Setiap cadangan penambahbaikan mesti melalui 8 langkah wajib:
  1. Simpan hipotesis asal (`baseline_hypothesis`).
  2. Tetapkan ujian boleh diukur (`metric`, `target_value`, `duration`).
  3. Rekod keputusan sebenar (`actual_value`).
  4. Bandingkan keputusan dengan sasaran (`delta`, `status`).
  5. Analisis punca kegagalan / kejayaan (`root_cause_analysis`).
  6. Cadangkan perubahan berstruktur (`proposed_change`, `risk_level`).
  7. Uji dalam persekitaran terkawal / sandbox (`staging_test_result`).
  8. Kelulusan manusia wajib (`human_approval`) untuk perubahan berisiko sederhana/tinggi sebelum diguna pakai.

---

## 7. Keperluan Bukan Fungsian (Non-Functional Requirements)

| Kategori | Keperluan |
| --- | --- |
| **Kebolehauditan (Auditability)** | Setiap output ejen mesti menyimpan versi prompt, model LLM digunakan, cap masa, penggunaan token, dan rujukan bukti sumber. |
| **Keselamatan & Kawalan Risiko** | Tiada pelaksanaan kod dijana AI secara terus pada hos pengeluaran; sebarang semakan kod berjalan dalam sandbox terasing. |
| **Kebolehpercayaan** | Proses ejen berjalan secara tak segerak (*asynchronous job queue*) dengan mekanisme *retry* dan *checkpointing* supaya kegagalan di Lapisan 6 tidak menghilangkan data Lapisan 1–5. |
| **Kos & Kuota** | Had bajet token bagi setiap projek/lapisan dan paparan anggaran kos sebelum menjalankan ejen berat. |
| **Prestasi** | Antaramuka bertindak balas < 300ms; output ejen distrim (*streaming*) atau dikemas kini secara langsung melalui SSE/WebSocket. |

---

## 8. Metrik Kejayaan (KPI)

- **Masa ke Pelan MVP:** Mengurangkan masa dari penyataan masalah ke spesifikasi + pelan pengesahan dari beberapa minggu kepada < 2 jam.
- **Kualiti Bukti:** 100% skor dalam Lapisan 4 mesti disokong oleh sekurang-kurangnya 1 rujukan bukti daripada Lapisan 2 (tiada skor "kosong" tanpa sumber).
- **Kadar Penapisan Idea Lemah:** Sekurang-kurangnya 50% idea awal yang lemah berjaya ditapis sebelum peringkat penulisan kod MVP.
- **Pematuhan Keselamatan Gelung:** 0 perubahan berisiko tinggi diterbitkan tanpa rekod kelulusan manusia.
