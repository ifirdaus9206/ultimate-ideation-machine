"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  Circle,
  Download,
  Play,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  AlertTriangle,
  RefreshCw,
  Menu,
  X,
  Terminal,
} from "lucide-react";
import CommandCenterModal from "@/components/CommandCenterModal";
import { CRITERIA_LABELS } from "@/lib/scoring";
import {
  PIPELINE_STAGES,
  STAGE_META,
  type EvidenceSource,
  type PipelineStage,
  type UimProject,
} from "@/types/uim";

interface Props {
  initialProjects: UimProject[];
  aiMode: "GEMINI_API" | "SIMULATION_ENGINE";
}

const PRESET_EXAMPLES = [
  {
    title: "Restaurant Inventory Forecasting",
    problemStatement:
      "Pemilik restoran kecil kehilangan 8-12% kos bahan mentah setiap minggu kerana anggaran pembelian masih dibuat secara manual tanpa ramalan jualan.",
    targetUsers: "Pemilik restoran kecil & pengurus dapur PKS",
    budgetAmount: 6000,
    budgetCurrency: "MYR",
    timelineWeeks: 6,
    desiredOutcome: "Mengurangkan pembaziran stok sekurang-kurangnya 30% dan menjimatkan 5 jam seminggu.",
  },
  {
    title: "Small Business Quotation Software",
    problemStatement:
      "Kontraktor dan perniagaan servis kecil mengambil masa terlalu lama untuk menyediakan sebut harga di Excel/Word dan kerap tersilap kira margin.",
    targetUsers: "Kontraktor, bengkel, dan penyedia servis PKS",
    budgetAmount: 5000,
    budgetCurrency: "MYR",
    timelineWeeks: 5,
    desiredOutcome: "Menjana sebut harga profesional melalui telefon/web dalam 2 minit dengan kiraan margin automatik.",
  },
  {
    title: "AI SOP Generator",
    problemStatement:
      "PKS menghadapi masalah latihan staf baharu kerana prosedur operasi (SOP) tidak didokumentasikan dan bergantung kepada ingatan pengurus.",
    targetUsers: "Pemilik PKS, pengurus operasi & HR",
    budgetAmount: 4500,
    budgetCurrency: "MYR",
    timelineWeeks: 4,
    desiredOutcome: "Menukarkan nota ringkas atau transkrip suara kepada dokumen SOP berstruktur dalam 10 minit.",
  },
];

export default function UimWorkspace({ initialProjects, aiMode }: Props) {
  const [projects, setProjects] = useState<UimProject[]>(initialProjects);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(
    initialProjects[0]?.id ?? null
  );
  const [activeStage, setActiveStage] = useState<PipelineStage>(
    initialProjects[0]?.currentStage ?? "PROBLEM_INTAKE"
  );
  const [showNewModal, setShowNewModal] = useState(initialProjects.length === 0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [commandCenterOpen, setCommandCenterOpen] = useState(false);
  const [loadingStage, setLoadingStage] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // New project form state
  const [formTitle, setFormTitle] = useState("");
  const [formProblem, setFormProblem] = useState("");
  const [formUsers, setFormUsers] = useState("");
  const [formBudget, setFormBudget] = useState(5000);
  const [formCurrency, setFormCurrency] = useState("MYR");
  const [formWeeks, setFormWeeks] = useState(6);
  const [formOutcome, setFormOutcome] = useState("");

  // Manual evidence form state
  const [evSource, setEvSource] = useState<EvidenceSource>("REDDIT");
  const [evKeyword, setEvKeyword] = useState("");
  const [evSummary, setEvSummary] = useState("");

  const activeProject = projects.find((p) => p.id === activeProjectId) ?? null;

  function updateProjectInState(updated: UimProject) {
    setProjects((prev) => {
      const exists = prev.some((p) => p.id === updated.id);
      if (exists) return prev.map((p) => (p.id === updated.id ? updated : p));
      return [updated, ...prev];
    });
  }

  function applyPreset(preset: (typeof PRESET_EXAMPLES)[number]) {
    setFormTitle(preset.title);
    setFormProblem(preset.problemStatement);
    setFormUsers(preset.targetUsers);
    setFormBudget(preset.budgetAmount);
    setFormCurrency(preset.budgetCurrency);
    setFormWeeks(preset.timelineWeeks);
    setFormOutcome(preset.desiredOutcome);
  }

  async function handleCreateProject(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setLoadingStage("CREATE");
    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: formTitle,
          problemStatement: formProblem,
          targetUsers: formUsers,
          budgetAmount: Number(formBudget),
          budgetCurrency: formCurrency,
          timelineWeeks: Number(formWeeks),
          desiredOutcome: formOutcome,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal mencipta projek");
      updateProjectInState(data.project);
      setActiveProjectId(data.project.id);
      setActiveStage("PROBLEM_INTAKE");
      setShowNewModal(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Ralat tidak dijangka");
    } finally {
      setLoadingStage(null);
    }
  }

  async function handleRunStage(stage: PipelineStage) {
    if (!activeProject) return;
    setErrorMsg(null);
    setLoadingStage(stage);
    try {
      const res = await fetch(`/api/projects/${activeProject.id}/run`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stage }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menjalankan ejen");
      updateProjectInState(data.project);
      setActiveStage(stage);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Ralat menjalankan ejen");
    } finally {
      setLoadingStage(null);
    }
  }

  async function handleAddEvidence(e: React.FormEvent) {
    e.preventDefault();
    if (!activeProject || !evKeyword.trim() || !evSummary.trim()) return;
    setErrorMsg(null);
    const res = await fetch(`/api/projects/${activeProject.id}/evidence`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        source: evSource,
        queryOrKeyword: evKeyword,
        summary: evSummary,
        painCategory: "MARKET_SIGNAL",
        evidenceStrength: evSource === "REDDIT" ? "HYPOTHESIS_SIGNAL" : "MODERATE",
      }),
    });
    const data = await res.json();
    if (res.ok) {
      updateProjectInState(data.project);
      setEvKeyword("");
      setEvSummary("");
    }
  }

  async function handleSelectIdea(ideaId: string) {
    if (!activeProject) return;
    const res = await fetch(`/api/projects/${activeProject.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ selectedIdeaId: ideaId }),
    });
    const data = await res.json();
    if (res.ok) updateProjectInState(data.project);
  }

  async function handleScoreChange(ideaId: string, field: string, value: number) {
    if (!activeProject) return;
    const res = await fetch(`/api/projects/${activeProject.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ updateEvaluation: { ideaId, scores: { [field]: value } } }),
    });
    const data = await res.json();
    if (res.ok) updateProjectInState(data.project);
  }

  async function handleApproval(gateId: string, decision: "APPROVED" | "REJECTED") {
    if (!activeProject) return;
    const res = await fetch(`/api/projects/${activeProject.id}/approvals`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        gateId,
        decision,
        decisionNotes: decision === "APPROVED" ? "Diluluskan oleh pemilik projek." : "Perlu semakan semula.",
      }),
    });
    const data = await res.json();
    if (res.ok) updateProjectInState(data.project);
  }

  async function handleDeleteProject(id: string) {
    const res = await fetch(`/api/projects/${id}`, { method: "DELETE" });
    if (res.ok) {
      const remaining = projects.filter((p) => p.id !== id);
      setProjects(remaining);
      if (activeProjectId === id) {
        setActiveProjectId(remaining[0]?.id ?? null);
        if (remaining.length === 0) setShowNewModal(true);
      }
    }
  }

  const pendingGatesForStage =
    activeProject?.approvalGates.filter(
      (g) => g.stage === activeStage && g.decision === "PENDING"
    ) ?? [];

  return (
    <div className="min-h-screen flex flex-col bg-[#090d16] text-slate-100">
      {/* Top Bar */}
      <header className="border-b border-slate-800 bg-[#0d1322]/90 backdrop-blur px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3 sticky top-0 z-20">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Senarai Projek"
            className="lg:hidden p-2 rounded-lg bg-slate-800/80 border border-slate-700 text-slate-200 cursor-pointer shrink-0"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
          <div className="h-8 w-8 sm:h-9 sm:w-9 rounded-lg bg-indigo-600/20 border border-indigo-500/40 flex items-center justify-center text-indigo-400 shrink-0">
            <Sparkles className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="font-semibold text-sm sm:text-base tracking-tight text-white truncate">
              Ultimate Ideation Machine (UIM)
            </h1>
            <p className="text-[11px] sm:text-xs text-slate-400 hidden sm:block">
              10 Lapisan Ejen · Kajian 4 Sumber · Skor 100 Mata · Gelung Pembelajaran Terkawal
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
          <span
            className={`text-[11px] sm:text-xs px-2.5 py-1 rounded-full border ${
              aiMode === "GEMINI_API"
                ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                : "bg-amber-500/10 border-amber-500/30 text-amber-300"
            }`}
          >
            {aiMode === "GEMINI_API" ? "Gemini API Aktif" : "Mod Simulasi"}
          </span>

          {activeProject && (
            <a
              href={`/api/projects/${activeProject.id}/export?format=md`}
              className="inline-flex items-center gap-1.5 text-xs px-2.5 sm:px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 transition"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden xs:inline">Eksport</span> MD
            </a>
          )}

          <button
            onClick={() => setCommandCenterOpen(true)}
            className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-200 transition cursor-pointer"
          >
            <Terminal className="w-3.5 h-3.5" />
            <span>/Command &amp; Skill</span>
          </button>

          <button
            onClick={() => {
              setShowNewModal(true);
              setMobileMenuOpen(false);
            }}
            className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Projek Baharu
          </button>
        </div>
      </header>

      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        {/* Left Sidebar: Projects (Collapsible on Mobile Portrait) */}
        <aside
          className={`${
            mobileMenuOpen ? "flex" : "hidden"
          } lg:flex w-full lg:w-64 border-b lg:border-b-0 lg:border-r border-slate-800 bg-[#0b101d] p-4 flex-col gap-3 shrink-0 max-h-64 lg:max-h-none`}
        >
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Projek Anda ({projects.length})
          </div>
          <div className="flex-1 overflow-y-auto space-y-2">
            {projects.length === 0 ? (
              <p className="text-xs text-slate-500">Belum ada projek. Cipta projek pertama anda.</p>
            ) : (
              projects.map((p) => {
                const isSelected = p.id === activeProjectId;
                return (
                  <div
                    key={p.id}
                    onClick={() => {
                      setActiveProjectId(p.id);
                      setShowNewModal(false);
                      setMobileMenuOpen(false);
                    }}
                    className={`group p-3 rounded-lg border cursor-pointer transition ${
                      isSelected
                        ? "bg-indigo-600/15 border-indigo-500/50 text-white"
                        : "bg-slate-900/50 border-slate-800 hover:border-slate-700 text-slate-300"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="font-medium text-sm leading-snug line-clamp-2">{p.title}</div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteProject(p.id);
                        }}
                        title="Padam projek"
                        className="opacity-100 lg:opacity-0 lg:group-hover:opacity-100 text-slate-500 hover:text-rose-400 transition cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
                      <span>{p.completedStages.length}/11 selesai</span>
                      <span className="truncate max-w-[100px]">{STAGE_META[p.currentStage].shortLabel}</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </aside>

        {/* Main Workspace */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 w-full min-w-0">
          {errorMsg && (
            <div className="mb-4 p-3 rounded-lg bg-rose-500/10 border border-rose-500/40 text-rose-200 text-sm flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {showNewModal || !activeProject ? (
            <div className="max-w-3xl mx-auto bg-[#0f172a] border border-slate-800 rounded-2xl p-6 shadow-xl">
              <h2 className="text-lg font-semibold text-white">Mulakan Projek UIM Baharu (Lapisan 1: Problem Intake)</h2>
              <p className="text-sm text-slate-400 mt-1">
                Masukkan masalah sebenar yang ingin diselesaikan, atau pilih salah satu templat kajian contoh di bawah:
              </p>

              <div className="flex flex-wrap gap-2 mt-4">
                {PRESET_EXAMPLES.map((preset) => (
                  <button
                    key={preset.title}
                    type="button"
                    onClick={() => applyPreset(preset)}
                    className="text-xs px-3 py-1.5 rounded-full bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/30 text-indigo-300 transition cursor-pointer"
                  >
                    Contoh: {preset.title}
                  </button>
                ))}
              </div>

              <form onSubmit={handleCreateProject} className="mt-5 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Tajuk Projek / Masalah</label>
                  <input
                    required
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    placeholder="cth: Restaurant Inventory Forecasting"
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Penerangan Masalah Sebenar</label>
                  <textarea
                    required
                    rows={3}
                    value={formProblem}
                    onChange={(e) => setFormProblem(e.target.value)}
                    placeholder="Apakah masalah utama yang dihadapi pengguna dan impaknya?"
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">Sasaran Pengguna</label>
                    <input
                      required
                      value={formUsers}
                      onChange={(e) => setFormUsers(e.target.value)}
                      placeholder="cth: Pemilik restoran PKS"
                      className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">Bajet ({formCurrency})</label>
                    <div className="flex gap-2">
                      <select
                        value={formCurrency}
                        onChange={(e) => setFormCurrency(e.target.value)}
                        className="px-2 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white"
                      >
                        <option value="MYR">MYR</option>
                        <option value="USD">USD</option>
                        <option value="SGD">SGD</option>
                      </select>
                      <input
                        type="number"
                        min={0}
                        value={formBudget}
                        onChange={(e) => setFormBudget(Number(e.target.value))}
                        className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">Garis Masa (Minggu)</label>
                    <input
                      type="number"
                      min={1}
                      max={104}
                      value={formWeeks}
                      onChange={(e) => setFormWeeks(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Hasil Dikehendaki</label>
                  <input
                    required
                    value={formOutcome}
                    onChange={(e) => setFormOutcome(e.target.value)}
                    placeholder="cth: Kurangkan pembaziran stok 30% dan jimat 5 jam seminggu"
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  {projects.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowNewModal(false)}
                      className="px-4 py-2 rounded-lg text-sm text-slate-300 hover:bg-slate-800 cursor-pointer"
                    >
                      Batal
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={loadingStage === "CREATE"}
                    className="px-5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-sm font-medium text-white cursor-pointer"
                  >
                    {loadingStage === "CREATE" ? "Memproses Lapisan 1..." : "Cipta & Jalankan Problem Intake"}
                  </button>
                </div>
              </form>
            </div>
          ) : (
            <div className="max-w-6xl mx-auto space-y-6">
              {/* 11-Layer Pipeline Stepper */}
              <section className="bg-[#0f172a] border border-slate-800 rounded-2xl p-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
                  <div className="min-w-0">
                    <h2 className="text-base sm:text-lg font-semibold text-white truncate">{activeProject.title}</h2>
                    <p className="text-xs text-slate-400">
                      Klik mana-mana lapisan untuk melihat hasil atau menjalankan ejen.
                    </p>
                  </div>
                  <button
                    onClick={() => handleRunStage(activeStage)}
                    disabled={loadingStage !== null}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-sm font-medium text-white transition cursor-pointer shrink-0"
                  >
                    {loadingStage === activeStage ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <Play className="w-4 h-4" />
                    )}
                    {loadingStage === activeStage
                      ? "Menjalankan Ejen..."
                      : `Jalankan ${STAGE_META[activeStage].label}`}
                  </button>
                </div>

                <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 xl:grid-cols-11 gap-2">
                  {PIPELINE_STAGES.map((stage) => {
                    const meta = STAGE_META[stage];
                    const done = activeProject.completedStages.includes(stage);
                    const isActive = activeStage === stage;
                    const hasPendingGate = activeProject.approvalGates.some(
                      (g) => g.stage === stage && g.decision === "PENDING"
                    );
                    return (
                      <button
                        key={stage}
                        onClick={() => setActiveStage(stage)}
                        className={`p-2 rounded-xl border text-left transition cursor-pointer relative ${
                          isActive
                            ? "bg-indigo-600/20 border-indigo-400 text-white"
                            : done
                            ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-200 hover:border-emerald-400/60"
                            : "bg-slate-900/60 border-slate-800 text-slate-400 hover:border-slate-700"
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[10px] font-bold opacity-80">L{meta.number}</span>
                          {done ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <Circle className="w-3.5 h-3.5 opacity-40" />
                          )}
                        </div>
                        <div className="text-xs font-medium truncate">{meta.shortLabel}</div>
                        {hasPendingGate && (
                          <span
                            title="Menunggu Kelulusan Manusia"
                            className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-amber-400 ring-2 ring-[#0f172a]"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Pending Human Approval Gate Banner */}
              {pendingGatesForStage.map((gate) => (
                <div
                  key={gate.id}
                  className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/40 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-3">
                    <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                    <div>
                      <div className="text-sm font-semibold text-amber-200">
                        Pintu Kelulusan Manusia (Risiko: {gate.riskLevel})
                      </div>
                      <p className="text-xs text-amber-100/80 mt-0.5">{gate.summaryForHuman}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => handleApproval(gate.id, "REJECTED")}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-200 cursor-pointer"
                    >
                      Tolak / Ulang
                    </button>
                    <button
                      onClick={() => handleApproval(gate.id, "APPROVED")}
                      className="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
                    >
                      Luluskan & Teruskan
                    </button>
                  </div>
                </div>
              ))}

              {/* Active Stage Content */}
              <section className="bg-[#0f172a] border border-slate-800 rounded-2xl p-6 space-y-5">
                <div className="border-b border-slate-800 pb-4 flex items-start justify-between">
                  <div>
                    <h3 className="text-base font-semibold text-white">{STAGE_META[activeStage].label}</h3>
                    <p className="text-sm text-slate-400 mt-0.5">{STAGE_META[activeStage].description}</p>
                  </div>
                </div>

                {/* STAGE 1: PROBLEM INTAKE */}
                {activeStage === "PROBLEM_INTAKE" && activeProject.intake && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-2">
                      <div className="text-xs uppercase text-slate-400 font-semibold">Masalah Teras</div>
                      <p className="text-sm text-slate-100">{activeProject.intake.coreProblem}</p>
                      <div className="pt-2 text-xs text-slate-400">
                        <strong>Sasaran Pengguna:</strong> {activeProject.intake.targetUsers}
                      </div>
                      <div className="text-xs text-slate-400">
                        <strong>Bajet & Masa:</strong> {activeProject.intake.budgetCurrency}{" "}
                        {activeProject.intake.budgetAmount.toLocaleString()} ({activeProject.intake.timelineWeeks} minggu)
                      </div>
                      <div className="text-xs text-slate-400">
                        <strong>Hasil Dikehendaki:</strong> {activeProject.intake.desiredOutcome}
                      </div>
                    </div>

                    <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-3">
                      <div className="text-xs uppercase text-slate-400 font-semibold">
                        Kata Kunci Kajian (Untuk Lapisan 2)
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {activeProject.intake.searchKeywords.map((kw, i) => (
                          <span
                            key={i}
                            className="text-xs px-2.5 py-1 rounded-full bg-indigo-500/15 border border-indigo-500/30 text-indigo-200"
                          >
                            {kw}
                          </span>
                        ))}
                      </div>
                      <div className="pt-2">
                        <div className="text-xs uppercase text-slate-400 font-semibold mb-1.5">
                          Soalan Susulan Kritikal
                        </div>
                        <ul className="list-disc list-inside text-xs text-slate-300 space-y-1">
                          {activeProject.intake.clarifyingQuestions.map((q, i) => (
                            <li key={i}>{q}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                )}

                {/* STAGE 2: MARKET RESEARCH (4 SOURCES) */}
                {activeStage === "MARKET_RESEARCH" && (
                  <div className="space-y-5">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {activeProject.marketEvidence.length === 0 ? (
                        <p className="text-sm text-slate-400 col-span-2">
                          Klik <strong>Jalankan 2. Market Research</strong> di atas untuk menganalisis 4 sumber (Google Trends, Google Play, G2, Reddit), atau tambah bukti secara manual di bawah.
                        </p>
                      ) : (
                        activeProject.marketEvidence.map((ev) => (
                          <div
                            key={ev.id}
                            className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-2"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300">
                                {ev.source}
                              </span>
                              <span
                                className={`text-[11px] px-2 py-0.5 rounded-full ${
                                  ev.evidenceStrength === "STRONG"
                                    ? "bg-emerald-500/15 text-emerald-300"
                                    : ev.evidenceStrength === "HYPOTHESIS_SIGNAL"
                                    ? "bg-amber-500/15 text-amber-300"
                                    : "bg-sky-500/15 text-sky-300"
                                }`}
                              >
                                {ev.evidenceStrength} · {ev.painCategory}
                              </span>
                            </div>
                            <div className="text-xs text-slate-400">Kata kunci: {ev.queryOrKeyword}</div>
                            <p className="text-sm text-slate-200">{ev.summary}</p>
                          </div>
                        ))
                      )}
                    </div>

                    <form
                      onSubmit={handleAddEvidence}
                      className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-3"
                    >
                      <div className="text-xs font-semibold uppercase text-slate-400">
                        Tambah Bukti Kajian Manual (Google Trends / Google Play / G2 / Reddit)
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <select
                          value={evSource}
                          onChange={(e) => setEvSource(e.target.value as EvidenceSource)}
                          className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                        >
                          <option value="GOOGLE_TRENDS">Google Trends</option>
                          <option value="GOOGLE_PLAY">Google Play (Ulasan Negatif)</option>
                          <option value="G2">G2 (Pesaing SaaS)</option>
                          <option value="REDDIT">Reddit (Petunjuk Hipotesis)</option>
                          <option value="CUSTOMER_INTERVIEW">Temu Bual Pelanggan</option>
                        </select>
                        <input
                          value={evKeyword}
                          onChange={(e) => setEvKeyword(e.target.value)}
                          placeholder="Kata kunci / Nama pesaing"
                          className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                        />
                        <button
                          type="submit"
                          className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-white cursor-pointer"
                        >
                          + Simpan Bukti
                        </button>
                      </div>
                      <textarea
                        rows={2}
                        value={evSummary}
                        onChange={(e) => setEvSummary(e.target.value)}
                        placeholder="Ringkasan dapatan atau petikan aduan pelanggan sebenar..."
                        className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                      />
                    </form>
                  </div>
                )}

                {/* STAGE 3: IDEA GENERATOR */}
                {activeStage === "IDEA_GENERATOR" && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {activeProject.ideas.length === 0 ? (
                      <p className="text-sm text-slate-400 col-span-3">
                        Klik <strong>Jalankan 3. Idea Generator</strong> untuk menjana konsep penyelesaian berdasarkan bukti Lapisan 2.
                      </p>
                    ) : (
                      activeProject.ideas.map((idea) => (
                        <div
                          key={idea.id}
                          className={`p-4 rounded-xl border space-y-2 ${
                            activeProject.selectedIdeaId === idea.id
                              ? "bg-indigo-600/10 border-indigo-500/50"
                              : "bg-slate-900/70 border-slate-800"
                          }`}
                        >
                          <div className="font-semibold text-sm text-white">{idea.title}</div>
                          <p className="text-xs text-slate-300">{idea.valueProposition}</p>
                          <div className="text-xs text-slate-400 pt-1">
                            <strong>Niche:</strong> {idea.targetNiche}
                          </div>
                          <div className="text-xs text-slate-400">
                            <strong>Pembezaan:</strong> {idea.differentiator}
                          </div>
                          <div className="text-xs text-emerald-300">
                            <strong>Pengewangan:</strong> {idea.monetizationModel}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}

                {/* STAGE 4: IDEA EVALUATOR (100-POINT SCORING SYSTEM) */}
                {activeStage === "IDEA_EVALUATOR" && (
                  <div className="space-y-4">
                    {activeProject.evaluations.length === 0 ? (
                      <p className="text-sm text-slate-400">
                        Klik <strong>Jalankan 4. Idea Evaluator</strong> untuk menilai semua idea mengikut sistem pemarkahan 100 mata.
                      </p>
                    ) : (
                      activeProject.evaluations.map((ev) => {
                        const idea = activeProject.ideas.find((i) => i.id === ev.ideaId);
                        const isSelected = activeProject.selectedIdeaId === ev.ideaId;
                        const criteriaKeys = [
                          "problemStrength",
                          "demandEvidence",
                          "willingnessToPay",
                          "competitionGap",
                          "buildFeasibility",
                          "retentionPotential",
                        ] as const;

                        return (
                          <div
                            key={ev.ideaId}
                            className={`p-5 rounded-xl border space-y-4 ${
                              isSelected
                                ? "bg-indigo-600/10 border-indigo-500/50"
                                : "bg-slate-900/70 border-slate-800"
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-3">
                              <div>
                                <div className="flex items-center gap-2">
                                  <h4 className="font-semibold text-white">{idea?.title}</h4>
                                  <span
                                    className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                                      ev.recommendation === "STRONG_GO"
                                        ? "bg-emerald-500/20 text-emerald-300"
                                        : ev.recommendation === "CONDITIONAL_GO"
                                        ? "bg-sky-500/20 text-sky-300"
                                        : ev.recommendation === "ITERATE"
                                        ? "bg-amber-500/20 text-amber-300"
                                        : "bg-rose-500/20 text-rose-300"
                                    }`}
                                  >
                                    {ev.totalScore}/100 · {ev.recommendation}
                                  </span>
                                </div>
                              </div>
                              <button
                                onClick={() => handleSelectIdea(ev.ideaId)}
                                className={`text-xs px-3 py-1.5 rounded-lg font-medium cursor-pointer ${
                                  isSelected
                                    ? "bg-emerald-600 text-white"
                                    : "bg-slate-800 hover:bg-slate-700 text-slate-200"
                                }`}
                              >
                                {isSelected ? "✓ Idea Dipilih untuk MVP" : "Pilih Idea Ini"}
                              </button>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                              {criteriaKeys.map((key) => {
                                const c = ev[key];
                                return (
                                  <div
                                    key={key}
                                    className="p-3 rounded-lg bg-slate-950/60 border border-slate-800 space-y-1.5"
                                  >
                                    <div className="flex items-center justify-between text-xs">
                                      <span className="text-slate-300 font-medium">{CRITERIA_LABELS[key]}</span>
                                      <span className="font-bold text-indigo-300">
                                        {c.score}/{c.max}
                                      </span>
                                    </div>
                                    <input
                                      type="range"
                                      min={0}
                                      max={c.max}
                                      value={c.score}
                                      onChange={(e) => handleScoreChange(ev.ideaId, key, Number(e.target.value))}
                                      className="w-full accent-indigo-500 cursor-pointer"
                                    />
                                    <p className="text-[11px] text-slate-400 leading-snug">{c.reason}</p>
                                  </div>
                                );
                              })}
                            </div>

                            <div className="text-xs text-amber-200/90 bg-amber-500/5 border border-amber-500/20 rounded-lg p-3">
                              <strong>Risiko Utama:</strong> {ev.keyRisks.join(" • ")}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                )}

                {/* STAGE 5: SOLUTION ARCHITECT */}
                {activeStage === "SOLUTION_ARCHITECT" && (
                  activeProject.architecture ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-3">
                        <div className="text-xs font-semibold uppercase text-emerald-400">Fungsi Must-Have (MVP)</div>
                        <ul className="list-disc list-inside text-xs text-slate-200 space-y-1">
                          {activeProject.architecture.mustHaveFeatures.map((f, i) => (
                            <li key={i}>{f}</li>
                          ))}
                        </ul>
                        <div className="text-xs font-semibold uppercase text-rose-400 pt-2">Luar Skop (Non-Goals)</div>
                        <ul className="list-disc list-inside text-xs text-slate-400 space-y-1">
                          {activeProject.architecture.nonGoals.map((f, i) => (
                            <li key={i}>{f}</li>
                          ))}
                        </ul>
                      </div>
                      <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-3">
                        <div className="text-xs font-semibold uppercase text-indigo-400">Timbunan Teknologi & API</div>
                        {activeProject.architecture.techStack.map((t, i) => (
                          <div key={i} className="text-xs text-slate-300">
                            <strong>{t.layer}:</strong> {t.choice} <span className="text-slate-500">— {t.reason}</span>
                          </div>
                        ))}
                        <div className="pt-2 space-y-1">
                          {activeProject.architecture.apiEndpoints.map((ep, i) => (
                            <div key={i} className="text-xs font-mono text-sky-300">
                              {ep.method} {ep.path} <span className="font-sans text-slate-400">— {ep.purpose}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm text-slate-400">Klik <strong>Jalankan 5. Solution Architect</strong> untuk menjana seni bina MVP.</p>
                  )
                )}

                {/* STAGE 6: MVP GENERATOR */}
                {activeStage === "MVP_GENERATOR" && (
                  activeProject.mvpArtifact ? (
                    <div className="space-y-4">
                      <pre className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-emerald-300 overflow-x-auto">
                        {activeProject.mvpArtifact.fileTree.join("\n")}
                      </pre>
                      {activeProject.mvpArtifact.files.map((file, i) => (
                        <div key={i} className="rounded-xl bg-slate-950 border border-slate-800 overflow-hidden">
                          <div className="px-4 py-2 bg-slate-900 border-b border-slate-800 text-xs font-mono text-indigo-300 flex justify-between">
                            <span>{file.path}</span>
                            <span className="font-sans text-slate-400">{file.purpose}</span>
                          </div>
                          <pre className="p-4 text-xs font-mono text-slate-200 overflow-x-auto">{file.snippet}</pre>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-slate-400">Klik <strong>Jalankan 6. MVP Generator</strong> untuk menjana struktur fail & kod permulaan.</p>
                  )
                )}

                {/* STAGE 7: TESTING AGENT */}
                {activeStage === "TESTING_AGENT" && (
                  activeProject.testReport ? (
                    <div className="space-y-4">
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        {[
                          { label: "Fungsi Teras", ok: activeProject.testReport.functionalPass },
                          { label: "Pengiraan", ok: activeProject.testReport.calculationPass },
                          { label: "Keselamatan", ok: activeProject.testReport.securityPass },
                          { label: "Kes Penggunaan", ok: activeProject.testReport.useCasePass },
                        ].map((item) => (
                          <div
                            key={item.label}
                            className={`p-3 rounded-xl border text-center ${
                              item.ok
                                ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                                : "bg-rose-500/10 border-rose-500/30 text-rose-300"
                            }`}
                          >
                            <div className="text-xs">{item.label}</div>
                            <div className="text-sm font-bold mt-1">{item.ok ? "LULUS" : "GAGAL"}</div>
                          </div>
                        ))}
                      </div>
                      <div className="space-y-2">
                        {activeProject.testReport.findings.map((f) => (
                          <div key={f.id} className="p-3 rounded-xl bg-slate-900/70 border border-slate-800 text-xs space-y-1">
                            <span className="font-bold text-amber-300">[{f.severity} · {f.category}]</span>{" "}
                            <span className="text-slate-200">{f.description}</span>
                            <div className="text-slate-400">Cadangan: {f.fixSuggestion}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm text-slate-400">Klik <strong>Jalankan 7. Testing Agent</strong> untuk menguji MVP.</p>
                  )
                )}

                {/* STAGE 8: BUSINESS VALIDATION */}
                {activeStage === "BUSINESS_VALIDATION" && (
                  activeProject.validationExperiments.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {activeProject.validationExperiments.map((exp) => (
                        <div key={exp.id} className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-2">
                          <span className="text-xs font-bold px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300">
                            {exp.experimentType}
                          </span>
                          <p className="text-sm text-slate-100">{exp.hypothesis}</p>
                          <div className="text-xs text-slate-400"><strong>Metrik:</strong> {exp.successMetric}</div>
                          <div className="text-xs text-emerald-300"><strong>Sasaran:</strong> {exp.targetThreshold}</div>
                          {exp.interviewScript.length > 0 && (
                            <div className="pt-2">
                              <div className="text-xs font-semibold text-slate-300 mb-1">Skrip Temu Bual Pelanggan:</div>
                              <ol className="list-decimal list-inside text-xs text-slate-400 space-y-1">
                                {exp.interviewScript.map((q, i) => (
                                  <li key={i}>{q}</li>
                                ))}
                              </ol>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-slate-400">Klik <strong>Jalankan 8. Business Validation</strong> untuk merangka eksperimen pasaran.</p>
                  )
                )}

                {/* STAGE 9: DEPLOYMENT PLANNER */}
                {activeStage === "DEPLOYMENT_PLANNER" && (
                  activeProject.deploymentPlan ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                      <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-2">
                        <div className="font-semibold text-indigo-300">Sasaran Hos & CI/CD</div>
                        <p className="text-slate-200">{activeProject.deploymentPlan.hostingTarget}</p>
                        <ul className="list-disc list-inside text-slate-300 space-y-1">
                          {activeProject.deploymentPlan.ciCdSteps.map((s, i) => <li key={i}>{s}</li>)}
                        </ul>
                      </div>
                      <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-2">
                        <div className="font-semibold text-emerald-300">Pemantauan & Pelan Rollback</div>
                        <ul className="list-disc list-inside text-slate-300 space-y-1">
                          {activeProject.deploymentPlan.monitoringMetrics.map((m, i) => <li key={i}>{m}</li>)}
                        </ul>
                        <div className="font-semibold text-amber-300 pt-2">Rollback</div>
                        <ul className="list-disc list-inside text-slate-400 space-y-1">
                          {activeProject.deploymentPlan.rollbackSteps.map((r, i) => <li key={i}>{r}</li>)}
                        </ul>
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm text-slate-400">Klik <strong>Jalankan 9. Deployment Planner</strong> untuk menyediakan pelan penerbitan.</p>
                  )
                )}

                {/* STAGE 10: PERFORMANCE REVIEW */}
                {activeStage === "PERFORMANCE_REVIEW" && (
                  activeProject.performanceReview ? (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        {activeProject.performanceReview.metricsSummary.map((m, i) => (
                          <div key={i} className="p-4 rounded-xl bg-slate-900/70 border border-slate-800">
                            <div className="text-xs text-slate-400">{m.metric}</div>
                            <div className="mt-1 flex items-baseline justify-between">
                              <span className="text-lg font-bold text-white">{m.actual}</span>
                              <span
                                className={`text-xs font-semibold ${
                                  m.status === "MET" ? "text-emerald-400" : "text-amber-400"
                                }`}
                              >
                                Sasaran: {m.target} ({m.status})
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                      <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 text-xs space-y-2">
                        <div className="font-semibold text-slate-300">Punca Sekatan (Bottlenecks)</div>
                        <ul className="list-disc list-inside text-slate-400 space-y-1">
                          {activeProject.performanceReview.bottlenecks.map((b, i) => <li key={i}>{b}</li>)}
                        </ul>
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm text-slate-400">Klik <strong>Jalankan 10. Performance Review</strong> untuk menganalisis prestasi produk.</p>
                  )
                )}

                {/* STAGE 11: CONTROLLED IMPROVEMENT LOOP */}
                {activeStage === "IMPROVEMENT_LOOP" && (
                  activeProject.improvements.length > 0 ? (
                    <div className="space-y-4">
                      {activeProject.improvements.map((imp) => (
                        <div key={imp.id} className="p-5 rounded-xl bg-slate-900/70 border border-slate-800 space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-300">
                              <ShieldCheck className="w-4 h-4" />
                              Gelung Pembelajaran Terkawal (Risiko: {imp.riskLevel})
                            </span>
                            <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-200">
                              Status: {imp.status}
                            </span>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                            <div><strong className="text-slate-300">1. Hipotesis Asal:</strong> <span className="text-slate-400">{imp.baselineHypothesis}</span></div>
                            <div><strong className="text-slate-300">2. Ujian Terukur:</strong> <span className="text-slate-400">{imp.measurableTest}</span></div>
                            <div><strong className="text-slate-300">3. Sasaran vs Sebenar:</strong> <span className="text-slate-400">{imp.targetValue} | {imp.actualValue}</span></div>
                            <div><strong className="text-slate-300">4. Punca Kegagalan:</strong> <span className="text-slate-400">{imp.rootCause}</span></div>
                            <div className="md:col-span-2">
                              <strong className="text-emerald-300">5. Cadangan Perubahan:</strong>{" "}
                              <span className="text-slate-200">{imp.proposedChange}</span>{" "}
                              <span className="text-emerald-400">
                                ({imp.sandboxTestPassed ? "Lulus Ujian Sandbox" : "Belum Diuji Sandbox"})
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-slate-400">
                      Klik <strong>Jalankan Improvement Loop</strong> untuk menjana hipotesis penambahbaikan terkawal (8 langkah) dengan pintu kelulusan manusia.
                    </p>
                  )
                )}
              </section>

              {/* Agent Audit Trail */}
              {activeProject.agentRuns.length > 0 && (
                <section className="bg-[#0f172a] border border-slate-800 rounded-2xl p-4">
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                    Log Audit Larian Ejen ({activeProject.agentRuns.length})
                  </div>
                  <div className="space-y-1.5 max-h-40 overflow-y-auto">
                    {activeProject.agentRuns.map((run) => (
                      <div
                        key={run.id}
                        className="text-xs flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-slate-950/60 border border-slate-800/80"
                      >
                        <div className="truncate">
                          <span className="font-semibold text-indigo-300">{STAGE_META[run.stage].label}</span>
                          <span className="text-slate-400"> — {run.summary}</span>
                        </div>
                        <span className="text-[11px] text-slate-500 shrink-0">
                          {run.mode} · {run.durationMs}ms
                        </span>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}
        </main>
      </div>

      <CommandCenterModal
        isOpen={commandCenterOpen}
        onClose={() => setCommandCenterOpen(false)}
        activeProjectTitle={activeProject?.title}
      />
    </div>
  );
}
