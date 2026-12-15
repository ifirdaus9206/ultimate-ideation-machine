# Skema Data & Kontrak API — Ultimate Ideation Machine (UIM)

**Versi:** 1.0  
**Pangkalan Data Sasaran:** PostgreSQL 16+ (sesuai dengan Drizzle ORM / Prisma)

---

## 1. Rajah Hubungan Entiti (ER Diagram)

```mermaid
erDiagram
    PROJECTS ||--o| PROBLEM_INTAKES : "mempunyai"
    PROJECTS ||--o{ MARKET_EVIDENCE : "mengumpul"
    PROJECTS ||--o{ IDEAS : "menjana"
    IDEAS ||--o{ IDEA_EVALUATIONS : "dinilai oleh"
    IDEAS ||--o| SOLUTION_ARCHITECTURES : "direka oleh"
    SOLUTION_ARCHITECTURES ||--o{ MVP_ARTIFACTS : "menghasilkan"
    MVP_ARTIFACTS ||--o{ TEST_REPORTS : "diuji oleh"
    IDEAS ||--o{ VALIDATION_EXPERIMENTS : "disahkan melalui"
    IDEAS ||--o| DEPLOYMENT_PLANS : "dirancang oleh"
    PROJECTS ||--o{ PERFORMANCE_REVIEWS : "disemak oleh"
    PERFORMANCE_REVIEWS ||--o{ IMPROVEMENT_HYPOTHESES : "mencetuskan"
    PROJECTS ||--o{ AGENT_RUNS : "merekod"
    PROJECTS ||--o{ APPROVAL_GATES : "memerlukan"
```

---

## 2. Skema Jadual Pangkalan Data (PostgreSQL DDL)

```sql
-- Jenis Enum Teras
CREATE TYPE pipeline_stage AS ENUM (
  'PROBLEM_INTAKE',
  'MARKET_RESEARCH',
  'IDEA_GENERATOR',
  'IDEA_EVALUATOR',
  'SOLUTION_ARCHITECT',
  'MVP_GENERATOR',
  'TESTING_AGENT',
  'BUSINESS_VALIDATION',
  'DEPLOYMENT_PLANNER',
  'PERFORMANCE_REVIEW',
  'IMPROVEMENT_LOOP'
);

CREATE TYPE stage_status AS ENUM (
  'PENDING', 'RUNNING', 'AWAITING_APPROVAL', 'APPROVED', 'REJECTED', 'FAILED'
);

CREATE TYPE evidence_source AS ENUM (
  'GOOGLE_TRENDS', 'GOOGLE_PLAY', 'G2', 'REDDIT', 'CUSTOMER_INTERVIEW', 'OTHER'
);

CREATE TYPE risk_level AS ENUM ('LOW', 'MEDIUM', 'HIGH');

-- 1. Projek Utama
CREATE TABLE projects (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id          UUID NOT NULL,
  title             TEXT NOT NULL,
  current_stage     pipeline_stage NOT NULL DEFAULT 'PROBLEM_INTAKE',
  status            stage_status NOT NULL DEFAULT 'PENDING',
  selected_idea_id  UUID NULL,
  max_cost_usd      NUMERIC(10, 2) DEFAULT 25.00,
  total_cost_usd    NUMERIC(10, 4) DEFAULT 0.0000,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Lapisan 1: Problem Intake
CREATE TABLE problem_intakes (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id        UUID NOT NULL UNIQUE REFERENCES projects(id) ON DELETE CASCADE,
  problem_statement TEXT NOT NULL,
  target_users      TEXT NOT NULL,
  budget_amount     NUMERIC(12, 2),
  budget_currency   TEXT DEFAULT 'MYR',
  timeline_weeks    INT,
  desired_outcome   TEXT NOT NULL,
  constraints_json  JSONB NOT NULL DEFAULT '{}'::jsonb,
  search_keywords   TEXT[] NOT NULL DEFAULT '{}',
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Lapisan 2: Market Research Evidence (4 Sumber)
CREATE TABLE market_evidence (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id        UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  source            evidence_source NOT NULL,
  source_url        TEXT,
  query_or_keyword  TEXT,
  summary           TEXT NOT NULL,
  pain_category     TEXT, -- cth: 'MISSING_FEATURE', 'UX_ISSUE', 'PRICING', 'LOCALIZATION', 'PERFORMANCE'
  evidence_strength TEXT NOT NULL CHECK (evidence_strength IN ('HYPOTHESIS_SIGNAL', 'MODERATE', 'STRONG')),
  raw_payload       JSONB NOT NULL DEFAULT '{}'::jsonb,
  collected_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Lapisan 3: Idea Generator
CREATE TABLE ideas (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id          UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  title               TEXT NOT NULL,
  value_proposition   TEXT NOT NULL,
  target_niche        TEXT NOT NULL,
  monetization_model  TEXT NOT NULL,
  differentiator      TEXT NOT NULL,
  linked_evidence_ids UUID[] NOT NULL DEFAULT '{}',
  status              TEXT NOT NULL DEFAULT 'DRAFT', -- DRAFT, SHORTLISTED, SELECTED, ARCHIVED
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Lapisan 4: Idea Evaluator (Skor 100 Mata - Bahagian 10)
CREATE TABLE idea_evaluations (
  id                        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  idea_id                   UUID NOT NULL REFERENCES ideas(id) ON DELETE CASCADE,
  score_problem_strength    INT NOT NULL CHECK (score_problem_strength BETWEEN 0 AND 20),
  score_demand_evidence     INT NOT NULL CHECK (score_demand_evidence BETWEEN 0 AND 20),
  score_willingness_to_pay  INT NOT NULL CHECK (score_willingness_to_pay BETWEEN 0 AND 20),
  score_competition_gap     INT NOT NULL CHECK (score_competition_gap BETWEEN 0 AND 15),
  score_build_feasibility   INT NOT NULL CHECK (score_build_feasibility BETWEEN 0 AND 15),
  score_retention_potential INT NOT NULL CHECK (score_retention_potential BETWEEN 0 AND 10),
  total_score               INT GENERATED ALWAYS AS (
    score_problem_strength + score_demand_evidence + score_willingness_to_pay +
    score_competition_gap + score_build_feasibility + score_retention_potential
  ) STORED,
  recommendation            TEXT NOT NULL CHECK (recommendation IN ('STRONG_GO', 'CONDITIONAL_GO', 'ITERATE', 'KILL')),
  rationale_json            JSONB NOT NULL, -- Justifikasi setiap kriteria + rujukan ID bukti
  key_risks                 TEXT[] NOT NULL DEFAULT '{}',
  evaluated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Lapisan 5: Solution Architect
CREATE TABLE solution_architectures (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  idea_id             UUID NOT NULL UNIQUE REFERENCES ideas(id) ON DELETE CASCADE,
  core_features       JSONB NOT NULL, -- Senarai MoSCoW (Must/Should/Could)
  tech_stack          JSONB NOT NULL,
  system_flow_mermaid TEXT NOT NULL,
  data_model_spec     JSONB NOT NULL,
  api_endpoints_spec  JSONB NOT NULL,
  version             INT NOT NULL DEFAULT 1,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Lapisan 6: MVP Generator
CREATE TABLE mvp_artifacts (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  architecture_id   UUID NOT NULL REFERENCES solution_architectures(id) ON DELETE CASCADE,
  version           INT NOT NULL DEFAULT 1,
  file_tree         JSONB NOT NULL,
  storage_uri       TEXT NOT NULL, -- Pautan ZIP / direktori kod dijana
  setup_guide_md    TEXT NOT NULL,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Lapisan 7: Testing Agent
CREATE TABLE test_reports (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mvp_artifact_id   UUID NOT NULL REFERENCES mvp_artifacts(id) ON DELETE CASCADE,
  functional_pass   BOOLEAN NOT NULL,
  calculation_pass  BOOLEAN NOT NULL,
  security_pass     BOOLEAN NOT NULL,
  use_case_pass     BOOLEAN NOT NULL,
  findings_json     JSONB NOT NULL DEFAULT '[]'::jsonb, -- Senarai pepijat & keterukan
  sandbox_log_uri   TEXT,
  executed_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Lapisan 8: Business Validation
CREATE TABLE validation_experiments (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  idea_id           UUID NOT NULL REFERENCES ideas(id) ON DELETE CASCADE,
  experiment_type   TEXT NOT NULL, -- cth: 'LANDING_PAGE', 'PRE_ORDER', 'CUSTOMER_INTERVIEW', 'CONCIERGE_MVP'
  hypothesis        TEXT NOT NULL,
  success_metric    TEXT NOT NULL,
  target_threshold  TEXT NOT NULL,
  interview_script  JSONB NOT NULL DEFAULT '[]'::jsonb,
  actual_result     JSONB,
  status            TEXT NOT NULL DEFAULT 'PLANNED', -- PLANNED, RUNNING, VALIDATED, INVALIDATED
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. Lapisan 9: Deployment Planner
CREATE TABLE deployment_plans (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  idea_id           UUID NOT NULL UNIQUE REFERENCES ideas(id) ON DELETE CASCADE,
  hosting_target    TEXT NOT NULL,
  env_vars_required TEXT[] NOT NULL DEFAULT '{}',
  ci_cd_pipeline_md TEXT NOT NULL,
  monitoring_plan   JSONB NOT NULL,
  rollback_plan_md  TEXT NOT NULL,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. Lapisan 10 & Gelung Pembelajaran Terkawal
CREATE TABLE performance_reviews (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id        UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  review_period     TEXT NOT NULL,
  metrics_snapshot  JSONB NOT NULL,
  user_feedback     JSONB NOT NULL,
  bottlenecks       TEXT[] NOT NULL DEFAULT '{}',
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE improvement_hypotheses (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  review_id             UUID NOT NULL REFERENCES performance_reviews(id) ON DELETE CASCADE,
  baseline_hypothesis   TEXT NOT NULL,
  measurable_test       TEXT NOT NULL,
  target_value          TEXT NOT NULL,
  actual_value          TEXT,
  root_cause            TEXT,
  proposed_change       TEXT NOT NULL,
  risk_level            risk_level NOT NULL,
  sandbox_test_passed   BOOLEAN DEFAULT FALSE,
  approval_gate_id      UUID,
  status                TEXT NOT NULL DEFAULT 'PROPOSED', -- PROPOSED, SANDBOX_TESTED, AWAITING_APPROVAL, APPROVED, REJECTED, APPLIED
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. Pintu Kelulusan Manusia & Log Audit Ejen
CREATE TABLE approval_gates (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id        UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  stage             pipeline_stage NOT NULL,
  risk_level        risk_level NOT NULL DEFAULT 'MEDIUM',
  summary_for_human TEXT NOT NULL,
  decision          TEXT NOT NULL DEFAULT 'PENDING' CHECK (decision IN ('PENDING', 'APPROVED', 'REJECTED')),
  decided_by        UUID,
  decision_notes    TEXT,
  decided_at        TIMESTAMPTZ,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE agent_runs (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id        UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  stage             pipeline_stage NOT NULL,
  prompt_version    TEXT NOT NULL,
  model_id          TEXT NOT NULL,
  input_tokens      INT DEFAULT 0,
  output_tokens     INT DEFAULT 0,
  cost_usd          NUMERIC(10, 5) DEFAULT 0,
  status            stage_status NOT NULL,
  error_message     TEXT,
  started_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at      TIMESTAMPTZ
);
```

---

## 3. Kontrak REST API Utama

Semua laluan di bawah berada di bawah prefix `/api/v1` dan menggunakan format `application/json`.

| Kaedah | Laluan | Penerangan |
| :---: | --- | --- |
| `POST` | `/projects` | Cipta projek UIM baharu. |
| `GET` | `/projects/:id` | Ambil status semasa projek, 10 lapisan, dan ringkasan kos. |
| `POST` | `/projects/:id/intake` | Simpan borang Lapisan 1 dan jalankan `Problem Intake Agent`. |
| `POST` | `/projects/:id/stages/:stage/run` | Cetuskan pelaksanaan ejen bagi lapisan tertentu (tak segerak, pulangkan `run_id`). |
| `GET` | `/projects/:id/stages/:stage/stream` | Strim (SSE) kemajuan masa nyata larian ejen. |
| `POST` | `/projects/:id/evidence/import` | Tambah bukti manual daripada Google Trends, Google Play, G2, atau Reddit. |
| `POST` | `/projects/:id/ideas/:ideaId/select` | Pilih idea pemenang daripada Lapisan 4 untuk diteruskan ke Lapisan 5. |
| `POST` | `/approvals/:gateId/decide` | Rekod kelulusan (`APPROVED` / `REJECTED`) dan nota manusia pada pintu semakan. |
| `POST` | `/projects/:id/improvements` | Cipta rekod hipotesis baharu dalam Gelung Pembelajaran Terkawal. |
| `GET` | `/projects/:id/export?format=md\|json` | Eksport keseluruhan dokumentasi projek (Lapisan 1–10). |

---

## 4. Contoh Payload Keputusan Pemarkahan (Lapisan 4)

```json
{
  "idea_id": "a9c1f2d0-4b3e-4e1a-9f88-123456789abc",
  "scores": {
    "problem_strength": { "score": 18, "max": 20, "evidence_ids": ["ev-01", "ev-04"], "reason": "Pemilik restoran rugi 8-12% bahan mentah setiap minggu akibat anggaran manual." },
    "demand_evidence": { "score": 16, "max": 20, "evidence_ids": ["ev-02", "ev-05"], "reason": "Carian 'restaurant inventory forecasting' meningkat 34% YoY; 19 aduan berulang di Reddit." },
    "willingness_to_pay": { "score": 17, "max": 20, "evidence_ids": ["ev-03"], "reason": "Pesaing di G2 mengenakan caj $79-$199/bulan dan aktif digunakan restoran kecil." },
    "competition_gap": { "score": 12, "max": 15, "evidence_ids": ["ev-06"], "reason": "Aplikasi Google Play sedia ada dikritik terlalu rumit dan tiada sokongan POS tempatan/BM." },
    "build_feasibility": { "score": 13, "max": 15, "evidence_ids": [], "reason": "MVP ramalan stok + import CSV POS boleh dibina dalam 4 minggu." },
    "retention_potential": { "score": 9, "max": 10, "evidence_ids": [], "reason": "Digunakan setiap hari/minggu untuk pesanan pembekal." }
  },
  "total_score": 85,
  "recommendation": "STRONG_GO",
  "key_risks": [
    "Keengganan staf dapur merekod stok harian secara konsisten",
    "Kepelbagaian format eksport sistem POS restoran kecil"
  ]
}
```
