# Pelan Seni Bina Teknikal — Ultimate Ideation Machine (UIM)

**Versi:** 1.0  
**Tarikh:** 15 Disember 2026

---

## 1. Falsafah Seni Bina

UIM direka sebagai sistem **State-Machine Workflow + Structured Multi-Agent Pipeline**, bukannya perbualan sembang (*free-form chat*) semata-mata. Prinsip terasnya:

1. **Deterministic Orchestration, Probabilistic Agents:** Aliran antara Lapisan 1 hingga 10 dikawal oleh *workflow engine* yang tegas (state machine), manakala setiap ejen hanya bertanggungjawab menghasilkan output JSON berstruktur mengikut skema yang disahkan (Zod/Pydantic).
2. **Evidence-First Pipeline:** Ejen hiliran (*downstream*) hanya menerima data berstruktur yang telah disahkan daripada lapisan terdahulu dan pangkalan data bukti — mengurangkan halusinasi.
3. **Human-in-the-Loop Gates:** Pintu kelulusan (*approval gates*) terbina dalam seni bina pada titik kritikal (selepas Lapisan 4, Lapisan 5, Lapisan 7, dan dalam Gelung Penambahbaikan).
4. **Sandbox Isolation:** Sebarang penjanaan atau pengujian kod oleh Lapisan 6 & 7 dijalankan secara terasing daripada sistem teras.

---

## 2. Rajah Seni Bina Sistem

```mermaid
flowchart TB
    subgraph Client["Lapisan Antaramuka (Frontend)"]
        UI[Next.js App Router UI<br/>Dashboard, Pipeline Stepper,<br/>Scorecard & Approval Center]
    end

    subgraph API["Lapisan Aplikasi & API (Backend)"]
        Gateway[Next.js Route Handlers / API]
        Auth[Auth & RBAC]
        Orch[Workflow Orchestrator<br/>State Machine 10 Lapisan]
        Gate[Approval Gate Manager<br/>Human-in-the-Loop]
    end

    subgraph Workers["Lapisan Orkestrasi & Ejen (Async Workers)"]
        Queue[Job Queue / Durable Workflow]
        AgentRunner[Agent Runtime Engine<br/>Structured JSON + Schema Validation]
        SearchAdapters[Market Research Connectors<br/>Trends / Play Store / G2 / Reddit]
        Sandbox[Isolated Test Sandbox<br/>Lint / Unit Test / Security Check]
    end

    subgraph Data["Lapisan Data & Storan"]
        DB[(PostgreSQL<br/>State, Evidence, Scores, Audit)]
        ObjStore[(Object Storage<br/>MVP Code Artifacts & Reports)]
        LLM[LLM Provider Gateway<br/>Gemini / OpenAI / Anthropic]
    end

    UI <-->|REST + SSE Streaming| Gateway
    Gateway --> Auth
    Gateway --> Orch
    Gateway --> Gate
    Orch --> Queue
    Queue --> AgentRunner
    AgentRunner <--> LLM
    AgentRunner <--> SearchAdapters
    AgentRunner <--> Sandbox
    AgentRunner --> DB
    AgentRunner --> ObjStore
    Gate --> DB
    Orch --> DB
```

---

## 3. Cadangan Timbunan Teknologi (Tech Stack)

Cadangan ini mengutamakan kelajuan pembangunan MVP, keselamatan jenis data (*end-to-end type safety*), dan kemudahan skala:

| Komponen | Pilihan Disyorkan | Justifikasi |
| --- | --- | --- |
| **Frontend & API** | **Next.js (App Router) + TypeScript + Tailwind CSS** | Satu codebase, sokongan Server Actions/Route Handlers, dan ekosistem komponen UI (shadcn/ui) yang pantas. |
| **Pengesahan Skema** | **Zod** | Menguatkuasakan kontrak input/output JSON bagi semua 10 ejen AI secara ketat. |
| **Pangkalan Data** | **PostgreSQL + Drizzle ORM** (atau Prisma) | Menyokong data hubungan (*relational*) + kolum `JSONB` untuk menyimpan artefak ejen dan log bukti dengan fleksibel. |
| **Orkestrasi AI** | **Vercel AI SDK / `@google/genai`** | Sokongan *structured outputs* (`generateObject` / JSON Schema), penstriman status, dan mudah bertukar model mengikut kompleksiti lapisan. |
| **Tugas Tak Segerak** | **Inngest / Trigger.dev / BullMQ** | Menjalankan ejen yang mengambil masa lama (30–180 saat) dengan *step retries*, *sleep/wait-for-approval*, dan ketahanan ralat. |
| **Storan Artefak** | **Cloudflare R2 / S3 / Storan Tempatan (Dev)** | Menyimpan pakej ZIP kod MVP, laporan ujian, dan eksport Markdown/PDF. |
| **Sandbox Ujian (L7)** | **Docker Container / E2B / Vercel Sandbox** | Mengasingkan pelaksanaan kod ujian dan pengimbas keselamatan daripada pelayan utama. |

---

## 4. Pemetaan Model AI Mengikut Lapisan (Cost & Quality Routing)

Tidak semua lapisan memerlukan model penaakulan paling mahal. Strategi penghalaan (*model routing*):

| Lapisan | Ejen | Profil Model Disyorkan | Sebab |
| :-: | --- | --- | --- |
| 1 | Problem Intake | Pantas / Ringan | Penstrukturan borang & soalan susulan pantas. |
| 2 | Market Research | Pantas + Tool Calling | Pemanggilan carian web/API dan pengekstrakan bukti pukal. |
| 3 | Idea Generator | Kreatif / Seimbang | Penjanaan variasi penyelesaian yang pelbagai. |
| 4 | Idea Evaluator | Penaakulan Tinggi (*Reasoning*) | Penilaian kritikal berwajaran 100 mata yang objektif dan anti-bias. |
| 5 | Solution Architect | Penaakulan Tinggi | Keputusan seni bina, skema data, dan aliran sistem yang tepat. |
| 6 | MVP Generator | Pakar Kod (*Coding Model*) | Penjanaan struktur fail dan kod yang bersih serta boleh dikompil. |
| 7 | Testing Agent | Pakar Kod + Sandbox | Penulisan kes ujian, semakan logik, dan audit keselamatan asas. |
| 8 | Business Validation | Seimbang | Reka bentuk eksperimen, skrip temu bual, dan halaman pengesahan. |
| 9 | Deployment Planner | Seimbang / Teknikal | Konfigurasi CI/CD, pemboleh ubah persekitaran, dan pelan operasi. |
| 10 | Performance Review | Penaakulan Tinggi | Analisis punca kegagalan dan pembentukan hipotesis terkawal. |

---

## 5. Seni Bina Penyambung Kajian Pasaran (4 Sumber)

Oleh kerana sesetengah platform (seperti G2 dan Google Play) mempunyai sekatan *scraping* / terma perkhidmatan, Lapisan 2 menggunakan **seni bina penyesuai hibrid (*Hybrid Connector Architecture*)**:

1. **Google Trends Connector:** Menggunakan API pihak ketiga yang sah (cth. SerpApi Google Trends) atau import CSV rasmi daripada Google Trends.
2. **Google Play Connector:** Menggunakan API metadata/ulasan rasmi atau servis agregator berlesen, dengan penapis khusus untuk ulasan 1–3 bintang dan pengelasan punca aduan.
3. **G2 Connector:** Menggunakan carian web berstruktur (*search API*) untuk mengekstrak ringkasan kategori, pesaing utama, dan tema pros/cons, ditambah keupayaan pengguna menampal nota kajian G2 secara manual.
4. **Reddit Connector:** Menggunakan Reddit API rasmi (OAuth) atau carian berindeks untuk corak frasa masalah (*"I wish there was an app for..."*, dsb.), dengan penandaan automatik `evidence_strength = "HYPOTHESIS_SIGNAL"` supaya ejen penilai tidak tersalah anggap komen individu sebagai bukti pasaran menyeluruh.

---

## 6. Reka Bentuk Gelung Pembelajaran Terkawal (Controlled Improvement Loop)

```mermaid
stateDiagram-v2
    [*] --> BaselineRecorded: 1. Simpan Hipotesis Asal
    BaselineRecorded --> ExperimentRunning: 2. Jalankan Ujian Boleh Diukur
    ExperimentRunning --> ResultsLogged: 3. Rekod Keputusan Sebenar
    ResultsLogged --> TargetCompared: 4. Banding Sasaran vs Sebenar
    TargetCompared --> RootCauseAnalyzed: 5. Kenal Pasti Punca
    RootCauseAnalyzed --> ChangeProposed: 6. Cadang Perubahan & Tahap Risiko
    ChangeProposed --> SandboxTested: 7. Uji Dalam Persekitaran Terkawal
    SandboxTested --> AwaitingHumanApproval: Risiko Sederhana / Tinggi
    SandboxTested --> ApprovedForRollout: Risiko Rendah + Ujian Lulus
    AwaitingHumanApproval --> ApprovedForRollout: Diluluskan Manusia
    AwaitingHumanApproval --> Rejected: Ditolak Manusia
    ApprovedForRollout --> [*]: Terbit & Jadi Baseline Baharu
    Rejected --> [*]
```

**Klasifikasi Tahap Risiko Perubahan:**
- **Rendah (*Low*):** Kemas kini teks dokumentasi, label UI kecil, atau penambahan kes ujian baharu.
- **Sederhana (*Medium*):** Perubahan wajaran skor, perubahan prompt ejen, atau penambahan fungsi bukan kritikal. *(Wajib kelulusan manusia)*
- **Tinggi (*High*):** Perubahan skema pangkalan data, kod teras pengeluaran, logik pembayaran/keselamatan, atau pivot strategi produk. *(Wajib kelulusan manusia + pelan rollback)*

---

## 7. Struktur Direktori Cadangan (Untuk Fasa Pembinaan MVP)

```text
idea-jadi-projek/
├── docs/                          # Dokumentasi spesifikasi (PRD, Architecture, Schema, Prompts)
├── src/
│   ├── app/                       # Next.js App Router (Halaman & API Routes)
│   │   ├── api/
│   │   │   ├── projects/          # CRUD projek & pencetus aliran kerja
│   │   │   ├── approvals/         # Endpoint kelulusan manusia
│   │   │   └── webhooks/          # Callback daripada job queue
│   │   └── projects/[id]/         # UI 10 lapisan, scorecard, dan gelung pembelajaran
│   ├── agents/                    # Definisi 10 ejen, prompt, dan skema Zod
│   │   ├── 01-problem-intake.ts
│   │   ├── ...
│   │   └── 10-performance-review.ts
│   ├── connectors/                # Penyesuai Google Trends, Play Store, G2, Reddit
│   ├── orchestrator/              # State machine & pengurus approval gates
│   ├── db/                        # Skema Drizzle/PostgreSQL & migrasi
│   └── lib/                       # Utiliti LLM, pengiraan skor, audit logger
├── package.json
└── README.md
```

---

## 8. Keselamatan, Privasi & Kawalan Kos

- **Pencegahan Prompt Injection:** Data mentah daripada Reddit, Google Play, dan G2 dibersihkan (*sanitized*) dan dibungkus dalam tag data berasingan (`<external_evidence>...</external_evidence>`) supaya ulasan berniat jahat tidak dapat memanipulasi arahan sistem ejen.
- **Kawalan Bajet Projek:** Setiap projek mempunyai `max_token_budget` dan `max_cost_usd`. Orkestrator menyemak baki sebelum memulakan setiap lapisan.
- **Jejak Audit Tidak Boleh Ubah (*Immutable Audit Log*):** Setiap larian ejen menyimpan `run_id`, `input_snapshot`, `output_snapshot`, `model_id`, `tokens_used`, dan `approved_by`.
