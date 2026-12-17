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
  Sliders,
  Cpu,
  LayoutGrid,
  FileCheck2,
  FastForward,
} from "lucide-react";
import CommandCenterModal from "@/components/CommandCenterModal";
import IdeaDiscoveryStudio from "@/components/IdeaDiscoveryStudio";
import ScoreGauge from "@/components/ScoreGauge";
import StoryboardBuilder from "@/components/StoryboardBuilder";
import WorkflowComposer from "@/components/WorkflowComposer";
import { CRITERIA_LABELS } from "@/lib/scoring";
import {
  createDefaultWorkflowPlan,
  STAGE_META,
  type EvidenceSource,
  type PipelineStage,
  type ProjectStoryboard,
  type UimProject,
  type WorkflowPlan,
} from "@/types/uim";

interface Props {
  initialProjects: UimProject[];
  aiMode: "GEMINI_API" | "SIMULATION_ENGINE";
}

type StudioZone = "PLAN" | "EXECUTE" | "STORYBOARD" | "REPORT";

const PRESET_EXAMPLES = [
  {
    title: "Fast Food Delivery App",
    problemStatement:
      "Pelanggan sukar membuat pesanan makanan segera tempatan dengan pantas kerana aplikasi sedia ada mengenakan caj komisen terlalu tinggi kepada peniaga dan penjejakan penghantaran tidak tepat.",
    targetUsers: "Peniaga makanan segera tempatan & pelanggan bandar",
    budgetAmount: 8000,
    budgetCurrency: "MYR",
    timelineWeeks: 8,
    desiredOutcome:
      "Aplikasi pesanan pantas dari menu hingga peta penghantaran langsung dengan komisen rendah dan UX ringkas.",
  },
  {
    title: "Restaurant Inventory Forecasting",
    problemStatement:
      "Pemilik restoran kecil kehilangan 8-12% kos bahan mentah setiap minggu kerana anggaran pembelian masih dibuat secara manual tanpa ramalan jualan.",
    targetUsers: "Pemilik restoran kecil & pengurus dapur PKS",
    budgetAmount: 6000,
    budgetCurrency: "MYR",
    timelineWeeks: 6,
    desiredOutcome:
      "Mengurangkan pembaziran stok sekurang-kurangnya 30% dan menjimatkan 5 jam seminggu.",
  },
  {
    title: "Small Business Quotation Software",
    problemStatement:
      "Kontraktor dan perniagaan servis kecil mengambil masa terlalu lama untuk menyediakan sebut harga di Excel/Word dan kerap tersilap kira margin.",
    targetUsers: "Kontraktor, bengkel, dan penyedia servis PKS",
    budgetAmount: 5000,
    budgetCurrency: "MYR",
    timelineWeeks: 5,
    desiredOutcome:
      "Menjana sebut harga profesional melalui telefon/web dalam 2 minit dengan kiraan margin automatik.",
  },
  {
    title: "AI SOP Generator",
    problemStatement:
      "PKS menghadapi masalah latihan staf baharu kerana prosedur operasi (SOP) tidak didokumentasikan dan bergantung kepada ingatan pengurus.",
    targetUsers: "Pemilik PKS, pengurus operasi & HR",
    budgetAmount: 4500,
    budgetCurrency: "MYR",
    timelineWeeks: 4,
    desiredOutcome:
      "Menukarkan nota ringkas atau transkrip suara kepada dokumen SOP berstruktur dalam 10 minit.",
  },
];

export default function UimWorkspace({ initialProjects, aiMode }: Props) {
  const [projects, setProjects] = useState<UimProject[]>(initialProjects);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(
    initialProjects[0]?.id ?? null
  );
  const [activeZone, setActiveZone] = useState<StudioZone>("PLAN");
  const [viewMode, setViewMode] = useState<"DISCOVERY" | "WORKSPACE">("DISCOVERY");
  const [activeDiscoveryTitle, setActiveDiscoveryTitle] = useState<string | undefined>(undefined);
  const [discoverySeedTitle, setDiscoverySeedTitle] = useState<string | null>(null);
  const [activeStage, setActiveStage] = useState<PipelineStage>(
    initialProjects[0]?.currentStage ?? "PROBLEM_INTAKE"
  );
  const [showNewModal, setShowNewModal] = useState(initialProjects.length === 0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [commandCenterOpen, setCommandCenterOpen] = useState(false);
  const [loadingStage, setLoadingStage] = useState<string | null>(null);
  const [autoRunning, setAutoRunning] = useState(false);
  const [generatingBoard, setGeneratingBoard] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // New project form state
  const [formTitle, setFormTitle] = useState("");
  const [formProblem, setFormProblem] = useState("");
  const [formUsers, setFormUsers] = useState("");
  const [formBudget, setFormBudget] = useState(6000);
  const [formCurrency, setFormCurrency] = useState("MYR");
  const [formWeeks, setFormWeeks] = useState(6);
  const [formOutcome, setFormOutcome] = useState("");

  // Manual evidence form state
  const [evSource, setEvSource] = useState<EvidenceSource>("REDDIT");
  const [evKeyword, setEvKeyword] = useState("");
  const [evSummary, setEvSummary] = useState("");

  const activeProject = projects.find((p) => p.id === activeProjectId) ?? null;
  const activePlan: WorkflowPlan =
    activeProject?.workflowPlan ?? createDefaultWorkflowPlan();
  const enabledSteps = activePlan.steps.filter((s) => s.enabled);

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
      setActiveZone("PLAN");
      setShowNewModal(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Ralat tidak dijangka");
    } finally {
      setLoadingStage(null);
    }
  }

  async function persistWorkflowPlan(nextPlan: WorkflowPlan) {
    if (!activeProject) return;
    // Optimistic update
    updateProjectInState({ ...activeProject, workflowPlan: nextPlan });
    await fetch(`/api/projects/${activeProject.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ workflowPlan: nextPlan }),
    });
  }

  async function handleDispatchToTeam() {
    if (!activeProject) return;
    const dispatched: WorkflowPlan = {
      ...activePlan,
      status: "DISPATCHED",
      dispatchedAt: new Date().toISOString(),
    };
    await persistWorkflowPlan(dispatched);
    const firstPending =
      dispatched.steps.find(
        (s) => s.enabled && !activeProject.completedStages.includes(s.stage)
      )?.stage ?? dispatched.steps.find((s) => s.enabled)?.stage ?? "PROBLEM_INTAKE";
    setActiveStage(firstPending);
    setActiveZone("EXECUTE");
  }

  async function runSingleStage(
    projectObj: UimProject,
    stage: PipelineStage
  ): Promise<UimProject> {
    const res = await fetch(`/api/projects/${projectObj.id}/run`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stage, project: projectObj }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Gagal menjalankan ejen");
    updateProjectInState(data.project);
    return data.project as UimProject;
  }

  async function handleRunStage(stage: PipelineStage) {
    if (!activeProject) return;
    setErrorMsg(null);
    setLoadingStage(stage);
    try {
      await runSingleStage(activeProject, stage);
      setActiveStage(stage);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Ralat menjalankan ejen");
    } finally {
      setLoadingStage(null);
    }
  }

  async function handleAutoRunSequence(
    overrideProject?: UimProject,
    ignoreGates = false
  ) {
    const targetProject = overrideProject || activeProject;
    if (!targetProject || autoRunning) return;
    setErrorMsg(null);
    setAutoRunning(true);
    try {
      let current = targetProject;
      const plan = current.workflowPlan ?? createDefaultWorkflowPlan();
      for (const step of plan.steps) {
        if (!step.enabled) continue;
        if (current.completedStages.includes(step.stage)) continue;

        setActiveStage(step.stage);
        setLoadingStage(step.stage);
        current = await runSingleStage(current, step.stage);
        setLoadingStage(null);

        if (!ignoreGates) {
          const pendingGate = current.approvalGates.find(
            (g) => g.stage === step.stage && g.decision === "PENDING"
          );
          if (step.requireApproval || pendingGate) {
            break;
          }
        }
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Ralat semasa larian automatik");
    } finally {
      setLoadingStage(null);
      setAutoRunning(false);
    }
  }

  async function handleGenerateStoryboard(deviceMode: "MOBILE" | "WEB") {
    if (!activeProject) return;
    setErrorMsg(null);
    setGeneratingBoard(true);
    try {
      const res = await fetch(`/api/projects/${activeProject.id}/storyboard`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deviceMode }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menjana storyboard");
      updateProjectInState(data.project);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Ralat storyboard");
    } finally {
      setGeneratingBoard(false);
    }
  }

  async function handleSaveStoryboard(next: ProjectStoryboard) {
    if (!activeProject) return;
    updateProjectInState({ ...activeProject, storyboard: next });
    await fetch(`/api/projects/${activeProject.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ storyboard: next }),
    });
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
        decisionNotes:
          decision === "APPROVED" ? "Diluluskan oleh pemilik projek." : "Perlu semakan semula.",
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

  const totalPendingGates =
    activeProject?.approvalGates.filter((g) => g.decision === "PENDING").length ?? 0;

  const topEvaluation = activeProject?.evaluations.length
    ? [...activeProject.evaluations].sort((a, b) => b.totalScore - a.totalScore)[0]
    : null;

  const completedEnabledCount = enabledSteps.filter((s) =>
    activeProject?.completedStages.includes(s.stage)
  ).length;
  const progressPct = enabledSteps.length
    ? Math.round((completedEnabledCount / enabledSteps.length) * 100)
    : 0;

  return (
    <div className="min-h-screen flex flex-col bg-[#060913] text-slate-100">
      {/* Top Bar */}
      <header className="border-b border-slate-800/80 bg-[#0b1020]/90 backdrop-blur-md px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3 sticky top-0 z-30">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Senarai Projek"
            className="lg:hidden p-2 rounded-lg bg-slate-800/80 border border-slate-700 text-slate-200 cursor-pointer shrink-0"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center text-white shadow-md shadow-indigo-950 shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h1 className="font-bold text-sm sm:text-base tracking-tight text-white truncate">
              Ultimate Ideation Machine <span className="text-indigo-400">v3.0</span>
            </h1>
            <p className="text-[11px] text-slate-400 hidden sm:block">
              Tajuk Idea → Masalah, Kos &amp; Platform → Peti Mesej AI → Starter Kit ZIP Neutral
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
          <div className="flex rounded-lg bg-slate-900 border border-slate-700 p-0.5">
            <button
              type="button"
              onClick={() => setViewMode("DISCOVERY")}
              className={`text-xs px-2.5 py-1 rounded-md font-semibold cursor-pointer transition ${
                viewMode === "DISCOVERY" ? "bg-indigo-600 text-white" : "text-slate-400 hover:text-white"
              }`}
            >
              ✨ Idea Discovery
            </button>
            <button
              type="button"
              onClick={() => setViewMode("WORKSPACE")}
              className={`text-xs px-2.5 py-1 rounded-md font-semibold cursor-pointer transition ${
                viewMode === "WORKSPACE" ? "bg-indigo-600 text-white" : "text-slate-400 hover:text-white"
              }`}
            >
              Studio Projek (Zon 1–4)
            </button>
          </div>

          <span
            className={`text-[11px] px-2.5 py-1 rounded-full border ${
              aiMode === "GEMINI_API"
                ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                : "bg-amber-500/10 border-amber-500/30 text-amber-300"
            }`}
          >
            {aiMode === "GEMINI_API" ? "Gemini API Aktif" : "Mod Simulasi"}
          </span>

          <button
            onClick={() => setCommandCenterOpen(true)}
            className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-200 transition cursor-pointer"
          >
            <Terminal className="w-3.5 h-3.5" />
            <span>/Command</span>
          </button>

          <button
            onClick={() => {
              setViewMode("WORKSPACE");
              setShowNewModal(true);
              setMobileMenuOpen(false);
            }}
            className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Projek Baharu
          </button>
        </div>
      </header>

      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        {/* Left Sidebar */}
        <aside
          className={`${
            mobileMenuOpen ? "flex" : "hidden"
          } lg:flex w-full lg:w-64 border-b lg:border-b-0 lg:border-r border-slate-800/80 bg-[#090e1c] p-4 flex-col gap-3 shrink-0 max-h-64 lg:max-h-none`}
        >
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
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
                      setViewMode("WORKSPACE");
                      setShowNewModal(false);
                      setMobileMenuOpen(false);
                    }}
                    className={`group p-3 rounded-xl border cursor-pointer transition ${
                      isSelected
                        ? "bg-indigo-600/15 border-indigo-500/50 text-white"
                        : "bg-slate-900/50 border-slate-800 hover:border-slate-700 text-slate-300"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="font-semibold text-sm leading-snug line-clamp-2">{p.title}</div>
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
                      <span>{p.storyboard?.screens.length ?? 0} skrin</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </aside>

        {/* Main Studio Workspace */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 w-full min-w-0">
          {errorMsg && (
            <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/40 text-rose-200 text-sm flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {viewMode === "DISCOVERY" ? (
            <IdeaDiscoveryStudio
              externalSeedTitle={discoverySeedTitle}
              onConsumeExternalSeed={() => setDiscoverySeedTitle(null)}
              onActiveDiscoveryChange={(d) => setActiveDiscoveryTitle(d?.ideaTitle)}
              onConvertedToProject={(proj, targetZone, autoRun) => {
                updateProjectInState(proj);
                setActiveProjectId(proj.id);
                setActiveZone(targetZone || "PLAN");
                setShowNewModal(false);
                setViewMode("WORKSPACE");
                if (autoRun) {
                  handleAutoRunSequence(proj, true);
                }
              }}
            />
          ) : showNewModal || !activeProject ? (
            <div className="max-w-3xl mx-auto bg-gradient-to-b from-[#111930] to-[#0c1222] border border-slate-800 rounded-2xl p-5 sm:p-7 shadow-2xl">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-300 bg-indigo-500/15 border border-indigo-500/30 px-2.5 py-0.5 rounded-full mb-2">
                <Sparkles className="w-3.5 h-3.5" />
                Mula Dari Idea → Jadi Pelan Kerja &amp; Skrin Visual
              </div>
              <h2 className="text-xl font-bold text-white">Cipta Projek UIM Baharu</h2>
              <p className="text-sm text-slate-400 mt-1">
                Pilih satu contoh pantas di bawah (termasuk <strong>Fast Food Delivery App</strong>) atau
                masukkan masalah sebenar anda sendiri:
              </p>

              <div className="flex flex-wrap gap-2 mt-4">
                {PRESET_EXAMPLES.map((preset) => (
                  <button
                    key={preset.title}
                    type="button"
                    onClick={() => applyPreset(preset)}
                    className="text-xs px-3 py-1.5 rounded-full bg-indigo-500/10 hover:bg-indigo-500/25 border border-indigo-500/30 text-indigo-200 transition cursor-pointer"
                  >
                    ✦ {preset.title}
                  </button>
                ))}
              </div>

              <form onSubmit={handleCreateProject} className="mt-5 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Tajuk Projek / Idea</label>
                  <input
                    required
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    placeholder="cth: Fast Food Delivery App"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-indigo-500"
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
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-indigo-500"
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
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">Bajet ({formCurrency})</label>
                    <div className="flex gap-2">
                      <select
                        value={formCurrency}
                        onChange={(e) => setFormCurrency(e.target.value)}
                        className="px-2 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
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
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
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
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Hasil Dikehendaki</label>
                  <input
                    required
                    value={formOutcome}
                    onChange={(e) => setFormOutcome(e.target.value)}
                    placeholder="cth: Aplikasi pesanan pantas dengan peta penghantaran langsung"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  {projects.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowNewModal(false)}
                      className="px-4 py-2 rounded-xl text-sm text-slate-300 hover:bg-slate-800 cursor-pointer"
                    >
                      Batal
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={loadingStage === "CREATE"}
                    className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 disabled:opacity-50 text-sm font-semibold text-white cursor-pointer"
                  >
                    {loadingStage === "CREATE"
                      ? "Menyediakan Studio..."
                      : "Cipta Projek & Masuk Studio Susun Pelan"}
                  </button>
                </div>
              </form>
            </div>
          ) : (
            <div className="max-w-6xl mx-auto space-y-5">
              {/* Executive Studio Summary Strip */}
              <div className="rounded-2xl bg-gradient-to-r from-[#0f172a] via-[#131c36] to-[#0f172a] border border-slate-800 p-4 sm:p-5 space-y-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg sm:text-xl font-bold text-white truncate">
                        {activeProject.title}
                      </h2>
                      <span
                        className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${
                          activePlan.status === "DISPATCHED"
                            ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                            : "bg-amber-500/15 border-amber-500/40 text-amber-300"
                        }`}
                      >
                        {activePlan.status === "DISPATCHED"
                          ? "Dihantar Ke Pasukan Ejen"
                          : "Draf — Susun Pelan Dulu"}
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-slate-400">
                      <span>Kemajuan: <strong className="text-white">{progressPct}%</strong> ({completedEnabledCount}/{enabledSteps.length} ejen)</span>
                      <span>Skor Tertinggi: <strong className="text-emerald-300">{topEvaluation ? `${topEvaluation.totalScore}/100` : "Belum dinilai"}</strong></span>
                      <span>Skrin Visual: <strong className="text-orange-300">{activeProject.storyboard?.screens.length ?? 0} skrin</strong></span>
                      {totalPendingGates > 0 && (
                        <span className="text-amber-300 font-semibold">
                          ⚠ {totalPendingGates} Kelulusan Menunggu
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="w-full md:w-48 shrink-0">
                    <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-indigo-500 via-violet-500 to-emerald-400 transition-all duration-500"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* 4-Zone Primary Navigation Tabs */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 pt-1">
                  {[
                    { id: "PLAN", label: "1. Susun Pelan Kerja", sub: "Susun ejen sebelum hantar", icon: Sliders },
                    { id: "EXECUTE", label: "2. Bilik Kawalan Ejen", sub: "Kajian, Skor 100 & MVP", icon: Cpu },
                    { id: "STORYBOARD", label: "3. Studio Skrin Visual", sub: "Tambah/padam skrin app", icon: LayoutGrid },
                    { id: "REPORT", label: "4. Pelan Kerja Akhir", sub: "Ringkasan & Eksport", icon: FileCheck2 },
                  ].map((z) => {
                    const Icon = z.icon;
                    const isCurrent = activeZone === z.id;
                    return (
                      <button
                        key={z.id}
                        type="button"
                        onClick={() => setActiveZone(z.id as StudioZone)}
                        className={`p-3 rounded-xl border text-left transition cursor-pointer flex items-center gap-2.5 ${
                          isCurrent
                            ? "bg-indigo-600/20 border-indigo-400 text-white shadow-inner"
                            : "bg-slate-900/60 border-slate-800 text-slate-300 hover:border-slate-700"
                        }`}
                      >
                        <Icon className={`w-4 h-4 shrink-0 ${isCurrent ? "text-indigo-300" : "text-slate-400"}`} />
                        <div className="min-w-0">
                          <div className="text-xs font-bold truncate">{z.label}</div>
                          <div className="text-[10px] text-slate-400 truncate">{z.sub}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* ZON 1: PRE-FLIGHT WORKFLOW COMPOSER */}
              {activeZone === "PLAN" && (
                <WorkflowComposer
                  plan={activePlan}
                  completedStages={activeProject.completedStages}
                  onChange={persistWorkflowPlan}
                  onDispatch={handleDispatchToTeam}
                />
              )}

              {/* ZON 2: LIVE TEAMWORK MISSION CONTROL */}
              {activeZone === "EXECUTE" && (
                <div className="space-y-5">
                  <section className="bg-[#0f172a] border border-slate-800 rounded-2xl p-4 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <h3 className="text-sm sm:text-base font-bold text-white">
                          Bilik Kawalan Pasukan Ejen (Mengikut Susunan Anda)
                        </h3>
                        <p className="text-xs text-slate-400">
                          Jalankan satu ejen atau tekan <strong>Jalankan Ikut Susunan</strong> (berhenti automatik di pintu kelulusan).
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          onClick={() => handleAutoRunSequence(undefined, true)}
                          disabled={loadingStage !== null || autoRunning}
                          className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-500 hover:to-fuchsia-500 disabled:opacity-50 text-xs font-bold text-white cursor-pointer"
                        >
                          {autoRunning ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                          {autoRunning ? "Auto AI Sedang Membina..." : "⚡ Auto Penuh Semua Lapisan"}
                        </button>
                        <button
                          onClick={() => handleAutoRunSequence(undefined, false)}
                          disabled={loadingStage !== null || autoRunning}
                          className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 disabled:opacity-50 text-xs font-semibold text-white cursor-pointer"
                        >
                          <FastForward className="w-3.5 h-3.5" />
                          Jalankan (Berhenti Di Kelulusan)
                        </button>
                        <button
                          onClick={() => handleRunStage(activeStage)}
                          disabled={loadingStage !== null || autoRunning}
                          className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-xs font-semibold text-white cursor-pointer"
                        >
                          {loadingStage === activeStage ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
                          Jalankan {STAGE_META[activeStage].shortLabel}
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 xl:grid-cols-11 gap-2">
                      {enabledSteps.map((step, idx) => {
                        const meta = STAGE_META[step.stage];
                        const done = activeProject.completedStages.includes(step.stage);
                        const isActive = activeStage === step.stage;
                        const hasPendingGate = activeProject.approvalGates.some(
                          (g) => g.stage === step.stage && g.decision === "PENDING"
                        );
                        return (
                          <button
                            key={step.stage}
                            onClick={() => setActiveStage(step.stage)}
                            className={`p-2 rounded-xl border text-left transition cursor-pointer relative ${
                              isActive
                                ? "bg-indigo-600/25 border-indigo-400 text-white"
                                : done
                                ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-200"
                                : "bg-slate-900/60 border-slate-800 text-slate-400 hover:border-slate-700"
                            }`}
                          >
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-[10px] font-bold opacity-80">#{idx + 1}</span>
                              {done ? (
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                              ) : (
                                <Circle className="w-3.5 h-3.5 opacity-40" />
                              )}
                            </div>
                            <div className="text-xs font-medium truncate">{meta.shortLabel}</div>
                            {hasPendingGate && (
                              <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-amber-400 ring-2 ring-[#0f172a]" />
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
                      className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/40 flex flex-col md:flex-row md:items-center justify-between gap-4"
                    >
                      <div className="flex items-start gap-3">
                        <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                        <div>
                          <div className="text-sm font-bold text-amber-200">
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
                          className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
                        >
                          Luluskan &amp; Teruskan
                        </button>
                      </div>
                    </div>
                  ))}

                  {/* Active Stage Output Card */}
                  <section className="bg-[#0f172a] border border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5">
                    <div className="border-b border-slate-800 pb-3 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-base font-bold text-white">{STAGE_META[activeStage].label}</h3>
                        <p className="text-xs sm:text-sm text-slate-400">{STAGE_META[activeStage].description}</p>
                      </div>
                      {activeStage === "SOLUTION_ARCHITECT" && (
                        <button
                          type="button"
                          onClick={() => setActiveZone("STORYBOARD")}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-orange-500/20 hover:bg-orange-500/30 border border-orange-500/40 text-orange-200 cursor-pointer"
                        >
                          <LayoutGrid className="w-3.5 h-3.5" />
                          Buka Studio Skrin Visual →
                        </button>
                      )}
                    </div>

                    {/* STAGE 1 */}
                    {activeStage === "PROBLEM_INTAKE" && activeProject.intake && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-2 text-xs">
                          <div className="uppercase text-indigo-300 font-semibold">Masalah Teras</div>
                          <p className="text-sm text-slate-100">{activeProject.intake.coreProblem}</p>
                          <div className="text-slate-400 pt-1"><strong>Sasaran:</strong> {activeProject.intake.targetUsers}</div>
                          <div className="text-slate-400">
                            <strong>Bajet &amp; Masa:</strong> {activeProject.intake.budgetCurrency}{" "}
                            {activeProject.intake.budgetAmount.toLocaleString()} ({activeProject.intake.timelineWeeks} minggu)
                          </div>
                          <div className="text-slate-400"><strong>Hasil:</strong> {activeProject.intake.desiredOutcome}</div>
                        </div>
                        <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-3">
                          <div className="text-xs uppercase text-indigo-300 font-semibold">Kata Kunci Kajian</div>
                          <div className="flex flex-wrap gap-1.5">
                            {activeProject.intake.searchKeywords.map((kw, i) => (
                              <span key={i} className="text-xs px-2.5 py-1 rounded-full bg-indigo-500/15 border border-indigo-500/30 text-indigo-200">
                                {kw}
                              </span>
                            ))}
                          </div>
                          <ul className="list-disc list-inside text-xs text-slate-300 space-y-1">
                            {activeProject.intake.clarifyingQuestions.map((q, i) => <li key={i}>{q}</li>)}
                          </ul>
                        </div>
                      </div>
                    )}

                    {/* STAGE 2 */}
                    {activeStage === "MARKET_RESEARCH" && (
                      <div className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                          {activeProject.marketEvidence.length === 0 ? (
                            <p className="text-sm text-slate-400 col-span-2">
                              Klik <strong>Jalankan Pasaran</strong> untuk mengumpul bukti daripada 4 sumber (Google Trends, Google Play, G2, Reddit).
                            </p>
                          ) : (
                            activeProject.marketEvidence.map((ev) => (
                              <div key={ev.id} className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-2">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-xs font-bold px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300">
                                    {ev.source}
                                  </span>
                                  <span className={`text-[11px] px-2 py-0.5 rounded-full ${
                                    ev.evidenceStrength === "STRONG"
                                      ? "bg-emerald-500/15 text-emerald-300"
                                      : ev.evidenceStrength === "HYPOTHESIS_SIGNAL"
                                      ? "bg-amber-500/15 text-amber-300"
                                      : "bg-sky-500/15 text-sky-300"
                                  }`}>
                                    {ev.evidenceStrength} · {ev.painCategory}
                                  </span>
                                </div>
                                <div className="text-xs text-slate-400">Kata kunci: {ev.queryOrKeyword}</div>
                                <p className="text-sm text-slate-200">{ev.summary}</p>
                              </div>
                            ))
                          )}
                        </div>

                        <form onSubmit={handleAddEvidence} className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-3">
                          <div className="text-xs font-semibold uppercase text-slate-400">Tambah Bukti Manual</div>
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                            <select value={evSource} onChange={(e) => setEvSource(e.target.value as EvidenceSource)} className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white">
                              <option value="GOOGLE_TRENDS">Google Trends</option>
                              <option value="GOOGLE_PLAY">Google Play</option>
                              <option value="G2">G2 (SaaS)</option>
                              <option value="REDDIT">Reddit (Hipotesis)</option>
                              <option value="CUSTOMER_INTERVIEW">Temu Bual Pelanggan</option>
                            </select>
                            <input value={evKeyword} onChange={(e) => setEvKeyword(e.target.value)} placeholder="Kata kunci / pesaing" className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white" />
                            <button type="submit" className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white cursor-pointer">+ Simpan Bukti</button>
                          </div>
                          <textarea rows={2} value={evSummary} onChange={(e) => setEvSummary(e.target.value)} placeholder="Ringkasan aduan/bukti sebenar..." className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white" />
                        </form>
                      </div>
                    )}

                    {/* STAGE 3 */}
                    {activeStage === "IDEA_GENERATOR" && (
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {activeProject.ideas.length === 0 ? (
                          <p className="text-sm text-slate-400 col-span-3">Klik <strong>Jalankan Idea</strong> untuk menjana konsep penyelesaian.</p>
                        ) : (
                          activeProject.ideas.map((idea) => (
                            <div key={idea.id} className={`p-4 rounded-xl border space-y-2 ${activeProject.selectedIdeaId === idea.id ? "bg-indigo-600/10 border-indigo-500/50" : "bg-slate-900/70 border-slate-800"}`}>
                              <div className="font-bold text-sm text-white">{idea.title}</div>
                              <p className="text-xs text-slate-300">{idea.valueProposition}</p>
                              <div className="text-xs text-slate-400"><strong>Niche:</strong> {idea.targetNiche}</div>
                              <div className="text-xs text-slate-400"><strong>Pembezaan:</strong> {idea.differentiator}</div>
                              <div className="text-xs text-emerald-300"><strong>Pengewangan:</strong> {idea.monetizationModel}</div>
                            </div>
                          ))
                        )}
                      </div>
                    )}

                    {/* STAGE 4: VISUAL 100-POINT SCORECARD WITH RADIAL GAUGE */}
                    {activeStage === "IDEA_EVALUATOR" && (
                      <div className="space-y-4">
                        {activeProject.evaluations.length === 0 ? (
                          <p className="text-sm text-slate-400">Klik <strong>Jalankan Skor 100</strong> untuk menilai semua idea.</p>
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
                              <div key={ev.ideaId} className={`p-5 rounded-2xl border space-y-4 ${isSelected ? "bg-indigo-600/10 border-indigo-500/50" : "bg-slate-900/70 border-slate-800"}`}>
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                  <div className="flex items-center gap-4">
                                    <ScoreGauge score={ev.totalScore} recommendation={ev.recommendation} />
                                    <div>
                                      <h4 className="font-bold text-base text-white">{idea?.title}</h4>
                                      <p className="text-xs text-slate-400 mt-0.5">{idea?.targetNiche}</p>
                                    </div>
                                  </div>
                                  <button
                                    onClick={() => handleSelectIdea(ev.ideaId)}
                                    className={`text-xs px-4 py-2 rounded-xl font-semibold cursor-pointer ${
                                      isSelected ? "bg-emerald-600 text-white" : "bg-slate-800 hover:bg-slate-700 text-slate-200"
                                    }`}
                                  >
                                    {isSelected ? "✓ Idea Dipilih untuk MVP & Skrin" : "Pilih Idea Ini"}
                                  </button>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                                  {criteriaKeys.map((key) => {
                                    const c = ev[key];
                                    return (
                                      <div key={key} className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1.5">
                                        <div className="flex items-center justify-between text-xs">
                                          <span className="text-slate-300 font-medium">{CRITERIA_LABELS[key]}</span>
                                          <span className="font-bold text-indigo-300">{c.score}/{c.max}</span>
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

                                <div className="text-xs text-amber-200/90 bg-amber-500/5 border border-amber-500/20 rounded-xl p-3">
                                  <strong>Risiko Utama:</strong> {ev.keyRisks.join(" • ")}
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    )}

                    {/* STAGE 5 */}
                    {activeStage === "SOLUTION_ARCHITECT" && (
                      activeProject.architecture ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                          <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-3">
                            <div className="font-bold uppercase text-emerald-400">Fungsi Must-Have (MVP)</div>
                            <ul className="list-disc list-inside text-slate-200 space-y-1">
                              {activeProject.architecture.mustHaveFeatures.map((f, i) => <li key={i}>{f}</li>)}
                            </ul>
                            <div className="font-bold uppercase text-rose-400 pt-2">Non-Goals</div>
                            <ul className="list-disc list-inside text-slate-400 space-y-1">
                              {activeProject.architecture.nonGoals.map((f, i) => <li key={i}>{f}</li>)}
                            </ul>
                          </div>
                          <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-3">
                            <div className="font-bold uppercase text-indigo-400">Timbunan Teknologi &amp; API</div>
                            {activeProject.architecture.techStack.map((t, i) => (
                              <div key={i} className="text-slate-300"><strong>{t.layer}:</strong> {t.choice} — <span className="text-slate-500">{t.reason}</span></div>
                            ))}
                            <div className="pt-2 space-y-1">
                              {activeProject.architecture.apiEndpoints.map((ep, i) => (
                                <div key={i} className="font-mono text-sky-300">{ep.method} {ep.path}</div>
                              ))}
                            </div>
                          </div>
                        </div>
                      ) : <p className="text-sm text-slate-400">Klik <strong>Jalankan Seni Bina</strong> untuk mereka bentuk MVP.</p>
                    )}

                    {/* STAGE 6 */}
                    {activeStage === "MVP_GENERATOR" && (
                      activeProject.mvpArtifact ? (
                        <div className="space-y-4">
                          <pre className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-emerald-300 overflow-x-auto">
                            {activeProject.mvpArtifact.fileTree.join("\n")}
                          </pre>
                          {activeProject.mvpArtifact.files.map((file, i) => (
                            <div key={i} className="rounded-xl bg-slate-950 border border-slate-800 overflow-hidden">
                              <div className="px-4 py-2 bg-slate-900 border-b border-slate-800 text-xs font-mono text-indigo-300">{file.path}</div>
                              <pre className="p-4 text-xs font-mono text-slate-200 overflow-x-auto">{file.snippet}</pre>
                            </div>
                          ))}
                        </div>
                      ) : <p className="text-sm text-slate-400">Klik <strong>Jalankan MVP</strong> untuk menjana struktur fail &amp; kod.</p>
                    )}

                    {/* STAGE 7 */}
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
                              <div key={item.label} className={`p-3 rounded-xl border text-center ${item.ok ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300" : "bg-rose-500/10 border-rose-500/30 text-rose-300"}`}>
                                <div className="text-xs">{item.label}</div>
                                <div className="text-sm font-bold mt-1">{item.ok ? "LULUS" : "GAGAL"}</div>
                              </div>
                            ))}
                          </div>
                          {activeProject.testReport.findings.map((f) => (
                            <div key={f.id} className="p-3 rounded-xl bg-slate-900/70 border border-slate-800 text-xs space-y-1">
                              <span className="font-bold text-amber-300">[{f.severity} · {f.category}]</span>{" "}
                              <span className="text-slate-200">{f.description}</span>
                              <div className="text-slate-400">Cadangan: {f.fixSuggestion}</div>
                            </div>
                          ))}
                        </div>
                      ) : <p className="text-sm text-slate-400">Klik <strong>Jalankan Ujian</strong> untuk menyemak MVP.</p>
                    )}

                    {/* STAGE 8 */}
                    {activeStage === "BUSINESS_VALIDATION" && (
                      activeProject.validationExperiments.length > 0 ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {activeProject.validationExperiments.map((exp) => (
                            <div key={exp.id} className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-2 text-xs">
                              <span className="font-bold px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300">{exp.experimentType}</span>
                              <p className="text-sm text-slate-100">{exp.hypothesis}</p>
                              <div className="text-emerald-300"><strong>Sasaran:</strong> {exp.targetThreshold}</div>
                              {exp.interviewScript.length > 0 && (
                                <ol className="list-decimal list-inside text-slate-400 space-y-1 pt-1">
                                  {exp.interviewScript.map((q, i) => <li key={i}>{q}</li>)}
                                </ol>
                              )}
                            </div>
                          ))}
                        </div>
                      ) : <p className="text-sm text-slate-400">Klik <strong>Jalankan Validasi</strong> untuk merangka eksperimen pelanggan.</p>
                    )}

                    {/* STAGE 9 */}
                    {activeStage === "DEPLOYMENT_PLANNER" && (
                      activeProject.deploymentPlan ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                          <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-2">
                            <div className="font-bold text-indigo-300">Hos &amp; CI/CD</div>
                            <p className="text-slate-200">{activeProject.deploymentPlan.hostingTarget}</p>
                            <ul className="list-disc list-inside text-slate-300 space-y-1">
                              {activeProject.deploymentPlan.ciCdSteps.map((s, i) => <li key={i}>{s}</li>)}
                            </ul>
                          </div>
                          <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-2">
                            <div className="font-bold text-emerald-300">Pemantauan &amp; Rollback</div>
                            <ul className="list-disc list-inside text-slate-300 space-y-1">
                              {activeProject.deploymentPlan.monitoringMetrics.map((m, i) => <li key={i}>{m}</li>)}
                            </ul>
                            <ul className="list-disc list-inside text-amber-300/90 space-y-1 pt-1">
                              {activeProject.deploymentPlan.rollbackSteps.map((r, i) => <li key={i}>{r}</li>)}
                            </ul>
                          </div>
                        </div>
                      ) : <p className="text-sm text-slate-400">Klik <strong>Jalankan Terbit</strong> untuk pelan penerbitan.</p>
                    )}

                    {/* STAGE 10 */}
                    {activeStage === "PERFORMANCE_REVIEW" && (
                      activeProject.performanceReview ? (
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                          {activeProject.performanceReview.metricsSummary.map((m, i) => (
                            <div key={i} className="p-4 rounded-xl bg-slate-900/70 border border-slate-800">
                              <div className="text-xs text-slate-400">{m.metric}</div>
                              <div className="mt-1 flex items-baseline justify-between">
                                <span className="text-lg font-bold text-white">{m.actual}</span>
                                <span className={`text-xs font-semibold ${m.status === "MET" ? "text-emerald-400" : "text-amber-400"}`}>
                                  {m.target} ({m.status})
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : <p className="text-sm text-slate-400">Klik <strong>Jalankan Prestasi</strong> untuk semakan metrik.</p>
                    )}

                    {/* STAGE 11 */}
                    {activeStage === "IMPROVEMENT_LOOP" && (
                      activeProject.improvements.length > 0 ? (
                        <div className="space-y-3">
                          {activeProject.improvements.map((imp) => (
                            <div key={imp.id} className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 text-xs space-y-2">
                              <div className="flex items-center justify-between">
                                <span className="inline-flex items-center gap-1.5 font-bold text-indigo-300">
                                  <ShieldCheck className="w-4 h-4" /> Gelung Terkawal (Risiko: {imp.riskLevel})
                                </span>
                                <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-200">{imp.status}</span>
                              </div>
                              <div><strong>Cadangan:</strong> {imp.proposedChange}</div>
                              <div className="text-slate-400"><strong>Punca:</strong> {imp.rootCause}</div>
                            </div>
                          ))}
                        </div>
                      ) : <p className="text-sm text-slate-400">Klik <strong>Jalankan Gelung</strong> untuk mencipta hipotesis penambahbaikan terkawal.</p>
                    )}
                  </section>
                </div>
              )}

              {/* ZON 3: VISUAL SCREEN STORYBOARD BUILDER */}
              {activeZone === "STORYBOARD" && (
                <StoryboardBuilder
                  storyboard={activeProject.storyboard}
                  projectTitle={activeProject.title}
                  onGenerate={handleGenerateStoryboard}
                  onSave={handleSaveStoryboard}
                  generating={generatingBoard}
                />
              )}

              {/* ZON 4: COMPLETE STRUCTURED ACTION PLAN & EXPORT */}
              {activeZone === "REPORT" && (
                <div className="space-y-5">
                  <div className="rounded-2xl bg-gradient-to-br from-emerald-950/40 via-[#0f172a] to-slate-950 border border-emerald-500/30 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h3 className="text-lg font-bold text-white">Pelan Kerja Lengkap &amp; Tersusun</h3>
                      <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
                        Gabungan susunan aliran kerja, skor 100 mata, skrin visual yang anda ubah suai, dan log ejen.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <a
                        href={`/api/projects/${activeProject.id}/export?format=md`}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Muat Turun Pelan (.MD)
                      </a>
                      <a
                        href={`/api/projects/${activeProject.id}/export?format=json`}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Eksport JSON
                      </a>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="p-4 rounded-2xl bg-[#0f172a] border border-slate-800 space-y-2">
                      <div className="text-xs uppercase text-indigo-300 font-bold">1. Pelan Pasukan Ejen</div>
                      <div className="text-2xl font-bold text-white">{completedEnabledCount}/{enabledSteps.length}</div>
                      <div className="text-xs text-slate-400">Ejen aktif telah selesai dilaksanakan mengikut susunan anda.</div>
                    </div>
                    <div className="p-4 rounded-2xl bg-[#0f172a] border border-slate-800 space-y-2">
                      <div className="text-xs uppercase text-emerald-300 font-bold">2. Skor Idea Terbaik</div>
                      <div className="text-2xl font-bold text-white">
                        {topEvaluation ? `${topEvaluation.totalScore}/100` : "—"}
                      </div>
                      <div className="text-xs text-slate-400">
                        {topEvaluation ? `Keputusan: ${topEvaluation.recommendation}` : "Jalankan Lapisan 4 untuk skor."}
                      </div>
                    </div>
                    <div className="p-4 rounded-2xl bg-[#0f172a] border border-slate-800 space-y-2">
                      <div className="text-xs uppercase text-orange-300 font-bold">3. Skrin Visual Website/App</div>
                      <div className="text-2xl font-bold text-white">
                        {activeProject.storyboard?.screens.length ?? 0} Skrin
                      </div>
                      <div className="text-xs text-slate-400">
                        {activeProject.storyboard
                          ? `Mod ${activeProject.storyboard.deviceMode} · Tema ${activeProject.storyboard.brandColor}`
                          : "Belum dijana — buka Zon 3."}
                      </div>
                    </div>
                  </div>

                  {activeProject.agentRuns.length > 0 && (
                    <section className="bg-[#0f172a] border border-slate-800 rounded-2xl p-4">
                      <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                        Log Audit Larian Ejen ({activeProject.agentRuns.length})
                      </div>
                      <div className="space-y-1.5 max-h-52 overflow-y-auto">
                        {activeProject.agentRuns.map((run) => (
                          <div key={run.id} className="text-xs flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-slate-950/60 border border-slate-800/80">
                            <div className="truncate">
                              <span className="font-semibold text-indigo-300">{STAGE_META[run.stage].label}</span>
                              <span className="text-slate-400"> — {run.summary}</span>
                            </div>
                            <span className="text-[11px] text-slate-500 shrink-0">{run.mode} · {run.durationMs}ms</span>
                          </div>
                        ))}
                      </div>
                    </section>
                  )}
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      <CommandCenterModal
        isOpen={commandCenterOpen}
        onClose={() => setCommandCenterOpen(false)}
        activeProjectTitle={activeProject?.title}
        activeDiscoveryTitle={activeDiscoveryTitle}
        onSendToDiscovery={(title) => {
          setDiscoverySeedTitle(title);
          setViewMode("DISCOVERY");
        }}
        onCreateProjectFromCommand={(proj) => {
          updateProjectInState(proj);
          setActiveProjectId(proj.id);
          setActiveZone("PLAN");
          setShowNewModal(false);
          setViewMode("WORKSPACE");
        }}
      />
    </div>
  );
}
