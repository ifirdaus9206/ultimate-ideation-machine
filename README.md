# Ultimate Ideation Machine (UIM) — *Idea Jadi Projek*

Platform orkestrasi ejen AI 10 lapisan yang menukarkan **masalah sebenar** kepada **peluang perniagaan yang disahkan, prototaip MVP, dan pelan pelaksanaan** melalui **Gelung Pembelajaran Terkawal berasaskan bukti**.

---

## Indeks Dokumen Spesifikasi

| # | Dokumen | Kandungan Utama |
| :-: | --- | --- |
| 1 | [PRD & Rubrik Skor 100 Mata](docs/01-PRD.md) | Visi, persona, skop MVP, keperluan fungsian 4 sumber kajian (Google Trends, Google Play, G2, Reddit), rubrik pemarkahan 100 mata (Bahagian 10), dan gelung pembelajaran terkawal. |
| 2 | [Pelan Seni Bina Teknikal](docs/02-ARCHITECTURE.md) | Rajah seni bina sistem, cadangan tech stack (Next.js, PostgreSQL, Drizzle, AI SDK, Job Queue, Sandbox), pemetaan model mengikut lapisan, penyambung hibrid 4 sumber, dan kawalan keselamatan/kos. |
| 3 | [Skema Data & Kontrak API](docs/03-DATA-SCHEMA.md) | Rajah ER, DDL PostgreSQL penuh untuk semua 10 lapisan + pintu kelulusan manusia + log audit, kontrak REST API `/api/v1`, dan contoh payload skor JSON. |
| 4 | [Spesifikasi & Prompt 10 Ejen](docs/04-AGENT-PROMPTS.md) | Peraturan keselamatan sejagat (*prompt injection guardrails*), spesifikasi input/output JSON, dan templat *system prompt* sedia guna untuk Lapisan 1 hingga 10. |

---

## Ringkasan Pelan Pelaksanaan (Roadmap Pembinaan MVP)

1. **Fasa 1 — Asas & Teras (Minggu 1):**
   - Sediakan projek Next.js + TypeScript + Tailwind CSS + PostgreSQL (Drizzle ORM).
   - Bina jadual pangkalan data berdasarkan `docs/03-DATA-SCHEMA.md` dan papan pemuka projek 10 lapisan.
2. **Fasa 2 — Enjin Penemuan & Pemarkahan (Minggu 2):**
   - Laksanakan Ejen 1–4 (`Problem Intake`, `Market Research`, `Idea Generator`, `Idea Evaluator`).
   - Integrasikan penyambung data hibrid (import & API) untuk Google Trends, Google Play, G2, dan Reddit serta papan skor 100 mata interaktif.
3. **Fasa 3 — Seni Bina, MVP & Pengujian (Minggu 3):**
   - Laksanakan Ejen 5–7 (`Solution Architect`, `MVP Generator`, `Testing Agent`) beserta pintu kelulusan manusia (*Approval Gate*) dan eksport kod/Markdown.
4. **Fasa 4 — Pengesahan Perniagaan, Pelancaran & Gelung Terkawal (Minggu 4):**
   - Laksanakan Ejen 8–10 (`Business Validation`, `Deployment Planner`, `Performance Review`) dan aliran 8 langkah Gelung Pembelajaran Terkawal.
