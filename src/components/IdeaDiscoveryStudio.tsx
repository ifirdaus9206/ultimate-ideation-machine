"use client";

import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FolderArchive,
  Globe,
  History,
  Layers,
  Map,
  MessageCircle,
  Plus,
  RefreshCw,
  Rocket,
  Sliders,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import DiscoveryChatPanel from "@/components/DiscoveryChatPanel";
import InteractivePrototypeStudio from "@/components/InteractivePrototypeStudio";
import MasterBigMap from "@/components/MasterBigMap";
import type { AntiSlopPresetId } from "@/lib/anti-slop-design";
import {
  evaluateReadiness,
  getDefaultHourlyRate,
  getStarterPrompt,
} from "@/lib/discovery-scoring";
import type {
  DeveloperRateType,
  ExportLanguage,
  IdeaDiscovery,
  MarketRegion,
  PlatformChoice,
  SeverityLevel,
  TechStackTemplate,
} from "@/types/discovery";
import type { UimProject } from "@/types/uim";

const LS_KEY = "uim_v3_discovery_history";

function safeText(v: unknown): string {
  if (typeof v === "string") return v;
  if (v === null || v === undefined) return "";
  return typeof v === "object" ? JSON.stringify(v) : String(v);
}

function safeArr<T>(v: unknown): T[] {
  return Array.isArray(v) ? (v as T[]) : [];
}

interface Props {
  onConvertedToProject: (
    project: UimProject,
    targetZone?: "PLAN" | "EXECUTE" | "STORYBOARD" | "REPORT",
    autoRun?: boolean
  ) => void;
  externalSeedTitle?: string | null;
  onConsumeExternalSeed?: () => void;
  onActiveDiscoveryChange?: (discovery: IdeaDiscovery | null) => void;
}

const QUICK_IDEAS = [
  "Aplikasi tempahan kedai gunting rambut",
  "Sistem inventori & ramalan stok restoran",
  "Perisian sebut harga & invois kontraktor PKS",
  "Platform penghantaran makanan segera tempatan",
];

export default function IdeaDiscoveryStudio({
  onConvertedToProject,
  externalSeedTitle,
  onConsumeExternalSeed,
  onActiveDiscoveryChange,
}: Props) {
  const [history, setHistory] = useState<IdeaDiscovery[]>([]);
  const [active, setActive] = useState<IdeaDiscovery | null>(null);
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [chatContext, setChatContext] = useState<string | null>(null);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [designPresetId, setDesignPresetId] = useState<AntiSlopPresetId>("WARM_TERRACOTTA");

  // Step 1 form
  const [ideaTitle, setIdeaTitle] = useState("");
  const [userIdeaNotes, setUserIdeaNotes] = useState("");
  const [userPagesInput, setUserPagesInput] = useState("");
  const [targetUsersHint, setTargetUsersHint] = useState("");
  const [region, setRegion] = useState<MarketRegion>("MALAYSIA");
  const [exportLanguage, setExportLanguage] = useState<ExportLanguage>("BM");
  const [rateType, setRateType] = useState<DeveloperRateType>("FREELANCER");
  const [customRate, setCustomRate] = useState(90);
  const [maxBudgetInput, setMaxBudgetInput] = useState("");

  // Step 3 custom inputs
  const [newProbTitle, setNewProbTitle] = useState("");
  const [newProbSev, setNewProbSev] = useState<SeverityLevel>("HIGH");
  const [newMustFeature, setNewMustFeature] = useState("");
  const [newExclFeature, setNewExclFeature] = useState("");

  useEffect(() => {
    onActiveDiscoveryChange?.(active);
  }, [active, onActiveDiscoveryChange]);

  useEffect(() => {
    if (externalSeedTitle && externalSeedTitle.trim()) {
      setIdeaTitle(externalSeedTitle.trim());
      setActive(null);
      setStep(1);
      onConsumeExternalSeed?.();
    }
  }, [externalSeedTitle, onConsumeExternalSeed]);

  // Load persisted history from localStorage (Choice A: persists on Vercel!)
  useEffect(() => {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as IdeaDiscovery[];
        if (Array.isArray(parsed)) setHistory(parsed);
      }
    } catch {
      // ignore
    }
  }, []);

  function persistLocal(updated: IdeaDiscovery) {
    setActive(updated);
    setHistory((prev) => {
      const next = [updated, ...prev.filter((d) => d.id !== updated.id)];
      try {
        localStorage.setItem(LS_KEY, JSON.stringify(next.slice(0, 30)));
      } catch {
        // ignore quota errors
      }
      return next;
    });
  }

  function removeFromLocal(id: string) {
    setHistory((prev) => {
      const next = prev.filter((d) => d.id !== id);
      try {
        localStorage.setItem(LS_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
    if (active?.id === id) {
      setActive(null);
      setStep(1);
    }
    fetch(`/api/discovery/${id}`, { method: "DELETE" }).catch(() => {});
  }

  async function handleStartDiscovery(e: React.FormEvent) {
    e.preventDefault();
    if (!ideaTitle.trim()) return;
    setError(null);
    setBusy("DISCOVER");
    try {
      const res = await fetch("/api/discovery", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ideaTitle: ideaTitle.trim(),
          userIdeaNotes: userIdeaNotes.trim() || undefined,
          userRequestedPages: userPagesInput
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          targetUsersHint: targetUsersHint.trim() || undefined,
          region,
          exportLanguage,
          rateType,
          customHourlyRate: rateType === "CUSTOM" ? Number(customRate) : undefined,
          maxBudget: maxBudgetInput ? Number(maxBudgetInput) : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menjalankan AI Discovery");
      persistLocal(data.discovery);
      setStep(2);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ralat tidak dijangka");
    } finally {
      setBusy(null);
    }
  }

  async function patchActive(payload: Record<string, unknown>) {
    if (!active) return;
    setError(null);
    const res = await fetch(`/api/discovery/${active.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...payload, discovery: active }),
    });
    const data = await res.json();
    if (res.ok && data.discovery) persistLocal(data.discovery);
  }

  async function handleToggleProblem(probId: string) {
    if (!active) return;
    const problems = active.problems.map((p) =>
      p.id === probId ? { ...p, selected: !p.selected } : p
    );
    await patchActive({ problems });
  }

  async function handleChangeSeverity(probId: string, sev: SeverityLevel) {
    if (!active) return;
    const problems = active.problems.map((p) =>
      p.id === probId ? { ...p, severity: sev } : p
    );
    await patchActive({
      problems,
      customization: {
        severityOverrides: { ...active.customization.severityOverrides, [probId]: sev },
      },
    });
  }

  async function handleAddUserProblem(e: React.FormEvent) {
    e.preventDefault();
    if (!newProbTitle.trim()) return;
    await patchActive({ addUserProblem: { title: newProbTitle.trim(), severity: newProbSev } });
    setNewProbTitle("");
  }

  async function handleRunAnalysis(includeBlueprint = false) {
    if (!active) return;
    setError(null);
    setBusy(includeBlueprint ? "BLUEPRINT" : "ANALYZE");
    try {
      const res = await fetch(`/api/discovery/${active.id}/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ discovery: active, includeBlueprint }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menjana analisis");
      persistLocal(data.discovery);
      setStep(includeBlueprint ? 5 : 4);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ralat menjana analisis");
    } finally {
      setBusy(null);
    }
  }

  async function handleRunBlueprint() {
    if (!active) return;
    setError(null);
    setBusy("BLUEPRINT");
    try {
      const res = await fetch(`/api/discovery/${active.id}/blueprint`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ discovery: active }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menjana Pelan Projek Lengkap");
      persistLocal(data.discovery);
      setStep(5);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ralat blueprint");
    } finally {
      setBusy(null);
    }
  }

  async function handleSendChat(message: string, contextTag?: string) {
    if (!active) return;
    setBusy("CHAT");
    try {
      const res = await fetch(`/api/discovery/${active.id}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, contextTag, discovery: active }),
      });
      const data = await res.json();
      if (res.ok && data.discovery) persistLocal(data.discovery);
    } finally {
      setBusy(null);
    }
  }

  async function handleChatChange(changeId: string, action: "APPLY_CHANGE" | "IGNORE_CHANGE") {
    if (!active) return;
    setBusy("CHAT");
    try {
      const res = await fetch(`/api/discovery/${active.id}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, changeId, discovery: active }),
      });
      const data = await res.json();
      if (res.ok && data.discovery) persistLocal(data.discovery);
    } finally {
      setBusy(null);
    }
  }

  async function handleAddChatNoteToPlan(messageId: string) {
    if (!active) return;
    setBusy("CHAT");
    try {
      const res = await fetch(`/api/discovery/${active.id}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "ADD_NOTE_TO_PLAN", messageId, discovery: active }),
      });
      const data = await res.json();
      if (res.ok && data.discovery) persistLocal(data.discovery);
    } finally {
      setBusy(null);
    }
  }

  async function handleDownload(format: "zip" | "pdf" | "md" | "json") {
    if (!active) return;
    setBusy(`EXPORT_${format}`);
    try {
      const res = await fetch(`/api/discovery/${active.id}/export`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ discovery: active, format, designPresetId }),
      });
      if (!res.ok) throw new Error("Gagal memuat turun fail");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      const slug = active.blueprint?.projectSlug || "project-starter-kit";
      a.href = url;
      a.download =
        format === "zip"
          ? `${slug}-starter-kit.zip`
          : format === "pdf"
          ? `${slug}-pelan-projek.pdf`
          : format === "md"
          ? `${slug}-PLAN.md`
          : `${slug}-plan.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal eksport");
    } finally {
      setBusy(null);
    }
  }

  async function handleConvertToProject(
    targetZone: "PLAN" | "EXECUTE" | "STORYBOARD" | "REPORT" = "PLAN",
    autoRun = false
  ) {
    if (!active) return;
    setBusy(autoRun ? "AUTO_CONVERT" : "CONVERT");
    try {
      const res = await fetch(`/api/discovery/${active.id}/convert`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ discovery: active, autoRun }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menukar ke projek");
      persistLocal(data.discovery);
      onConvertedToProject(data.project, targetZone, autoRun);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ralat menukar ke projek");
    } finally {
      setBusy(null);
    }
  }

  function handleExportHistory() {
    const blob = new Blob([JSON.stringify(history, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "sejarah-penemuan-idea.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleImportHistory(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    file.text().then((txt) => {
      try {
        const parsed = JSON.parse(txt) as IdeaDiscovery[];
        if (Array.isArray(parsed)) {
          setHistory(parsed);
          localStorage.setItem(LS_KEY, JSON.stringify(parsed.slice(0, 30)));
        }
      } catch {
        setError("Fail sejarah JSON tidak sah.");
      }
    });
  }

  const readiness = active ? evaluateReadiness(active) : null;
  const starterPrompt = active ? getStarterPrompt(active) : "";

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      {/* Top Wizard Header + Stepper */}
      <div className="rounded-2xl bg-gradient-to-br from-indigo-950/70 via-[#0f172a] to-slate-950 border border-indigo-500/30 p-4 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 rounded-full">
              <Sparkles className="w-3.5 h-3.5" />
              UIM v3.0 · Taip Tajuk Idea → Pelan Projek Lengkap → Muat Turun ZIP
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-white mt-1.5">
              {active ? active.ideaTitle : "Mula Dari Tajuk Projek / Idea Sahaja"}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {active && (
              <button
                type="button"
                onClick={() => {
                  setActive(null);
                  setStep(1);
                }}
                className="text-xs px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 cursor-pointer"
              >
                + Idea Baharu
              </button>
            )}
            <button
              type="button"
              onClick={handleExportHistory}
              title="Eksport sejarah sesi"
              className="inline-flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Sejarah ({history.length})
            </button>
            <label className="inline-flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              Import
              <input type="file" accept="application/json" onChange={handleImportHistory} className="hidden" />
            </label>
          </div>
        </div>

        {/* 5-Step Progress Pills */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {[
            { n: 1, label: "1. Tajuk & Tetapan" },
            { n: 2, label: "2. Masalah, Kos & Platform" },
            { n: 3, label: "3. Ubah Suai" },
            { n: 4, label: "4. Analisis Tersuai" },
            { n: 5, label: "5. Blueprint & ZIP" },
          ].map((s) => {
            const disabled = s.n > 1 && !active;
            return (
              <button
                key={s.n}
                type="button"
                disabled={disabled}
                onClick={() => setStep(s.n as typeof step)}
                className={`px-3 py-2 rounded-xl border text-xs font-semibold text-left transition cursor-pointer disabled:opacity-35 ${
                  step === s.n
                    ? "bg-indigo-600/25 border-indigo-400 text-white"
                    : "bg-slate-900/60 border-slate-800 text-slate-300 hover:border-slate-700"
                }`}
              >
                {s.label}
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/40 text-rose-200 text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* STEP 1: INPUT TAJUK + PASARAN + KADAR PEMBANGUN + SEJARAH */}
      {step === 1 && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <form
            onSubmit={handleStartDiscovery}
            className="lg:col-span-2 rounded-2xl bg-[#0f172a] border border-slate-800 p-5 sm:p-6 space-y-4"
          >
            <div>
              <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                Tajuk Projek / Idea Anda (Wajib)
              </label>
              <input
                required
                value={ideaTitle}
                onChange={(e) => setIdeaTitle(e.target.value)}
                placeholder="cth: Aplikasi tempahan kedai gunting rambut"
                className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-indigo-500"
              />
              <div className="flex flex-wrap gap-1.5 mt-2">
                {QUICK_IDEAS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => setIdeaTitle(q)}
                    className="text-[11px] px-2.5 py-1 rounded-full bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/30 text-indigo-300 cursor-pointer"
                  >
                    ✦ {q}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-emerald-300 mb-1">
                Cadangan Idea &amp; Aliran Anda Sendiri (AI Bina Ikut Idea Anda — Bukan Reka Lain)
              </label>
              <textarea
                rows={3}
                value={userIdeaNotes}
                onChange={(e) => setUserIdeaNotes(e.target.value)}
                placeholder="Terangkan konsep, ciri utama, atau pengalaman pengguna yang anda mahu dalam website/app ini..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Halaman Yang Anda Mahu Dalam Prototaip (asingkan dengan koma — pilihan)
              </label>
              <input
                value={userPagesInput}
                onChange={(e) => setUserPagesInput(e.target.value)}
                placeholder="cth: Utama, Log Masuk, Dashboard, Tempahan, Sejarah, Tetapan"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  <Globe className="w-3.5 h-3.5 inline mr-1 text-sky-400" />
                  Pasaran &amp; Mata Wang
                </label>
                <select
                  value={region}
                  onChange={(e) => {
                    const next = e.target.value as MarketRegion;
                    setRegion(next);
                    setExportLanguage(next === "MALAYSIA" ? "BM" : "EN");
                    setCustomRate(getDefaultHourlyRate(next, rateType));
                  }}
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                >
                  <option value="MALAYSIA">Malaysia (MYR · Pesaing &amp; Harga Tempatan)</option>
                  <option value="GLOBAL">Global (USD · Pasaran Antarabangsa)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Bahasa Fail Eksport (Starter Kit)
                </label>
                <select
                  value={exportLanguage}
                  onChange={(e) => setExportLanguage(e.target.value as ExportLanguage)}
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                >
                  <option value="BM">Bahasa Melayu (BM)</option>
                  <option value="EN">English (EN)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Kadar Kos Pembangun
                </label>
                <select
                  value={rateType}
                  onChange={(e) => {
                    const next = e.target.value as DeveloperRateType;
                    setRateType(next);
                    setCustomRate(getDefaultHourlyRate(region, next));
                  }}
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                >
                  <option value="SELF">Bina Sendiri (Kos masa sahaja · 0/jam)</option>
                  <option value="FREELANCER">
                    Freelancer ({region === "MALAYSIA" ? "~RM 90/jam" : "~USD 45/hr"})
                  </option>
                  <option value="AGENCY">
                    Agensi ({region === "MALAYSIA" ? "~RM 200/jam" : "~USD 115/hr"})
                  </option>
                  <option value="CUSTOM">Tersuai (Taip kadar sejam sendiri)</option>
                </select>
              </div>

              {rateType === "CUSTOM" ? (
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Kadar Sejam Tersuai ({region === "MALAYSIA" ? "MYR" : "USD"})
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={customRate}
                    onChange={(e) => setCustomRate(Number(e.target.value))}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Bajet Maksimum (Pilihan · {region === "MALAYSIA" ? "MYR" : "USD"})
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={maxBudgetInput}
                    onChange={(e) => setMaxBudgetInput(e.target.value)}
                    placeholder="Kosongkan jika belum pasti"
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                  />
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Sasaran Pengguna (Pilihan — AI akan teka jika dikosongkan)
              </label>
              <input
                value={targetUsersHint}
                onChange={(e) => setTargetUsersHint(e.target.value)}
                placeholder="cth: Pemilik kedai gunting rambut & pelanggan lelaki bandar"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
              />
            </div>

            <button
              type="submit"
              disabled={busy === "DISCOVER"}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 disabled:opacity-50 text-sm font-bold text-white flex items-center justify-center gap-2 cursor-pointer"
            >
              {busy === "DISCOVER" ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              {busy === "DISCOVER"
                ? "AI Sedang Mencari Masalah, Kos & Platform..."
                : "Jalankan AI Discovery Automatik"}
            </button>
          </form>

          {/* Saved History Panel */}
          <div className="rounded-2xl bg-[#0f172a] border border-slate-800 p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase text-slate-300">
              <History className="w-4 h-4 text-indigo-400" />
              Sejarah Sesi Penemuan ({history.length})
            </div>
            {history.length === 0 ? (
              <p className="text-xs text-slate-500">
                Belum ada sejarah. Semua sesi idea anda disimpan secara automatik dalam pelayar ini supaya boleh dibuka semula bila-bila masa.
              </p>
            ) : (
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {history.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => {
                      setActive(item);
                      setStep(item.blueprint ? 5 : item.analysis ? 4 : 2);
                    }}
                    className="p-3 rounded-xl bg-slate-900/70 hover:bg-slate-800/80 border border-slate-800 cursor-pointer flex items-start justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white truncate">{item.ideaTitle}</div>
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        {item.market.region} ({item.market.currency}) · {item.problems.length} masalah · v
                        {item.versions.length}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeFromLocal(item.id);
                      }}
                      className="text-slate-500 hover:text-rose-400 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* STEP 2: GABUNGAN IDEA + MASALAH (TINGGI / SEDERHANA / RENDAH) + KOS + PLATFORM */}
      {step === 2 && active && (
        <div className="space-y-5">
          {/* United Concept: Owner's Idea + AI Expansion Ideas */}
          <div className="rounded-2xl bg-gradient-to-br from-indigo-950/60 via-[#0f172a] to-emerald-950/30 border border-indigo-500/35 p-4 sm:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-indigo-300 bg-indigo-500/15 border border-indigo-500/30 px-2.5 py-0.5 rounded-full">
                  <Sparkles className="w-3.5 h-3.5" />
                  Idea Anda + Cadangan Perkembangan Sudut AI (Bersatu Lebih Detail)
                </div>
                <p className="text-xs text-slate-300 mt-1">
                  <strong>Idea Asal Anda:</strong> {active.userIdeaNotes || active.ideaTitle}
                </p>
              </div>
              <span className="text-[11px] text-emerald-300 font-semibold shrink-0">
                {safeArr<{ selected?: boolean }>(active.aiEnhancements).filter((e) => e.selected).length} idea AI disatukan
              </span>
            </div>

            {safeArr<{
              id: string;
              title: string;
              category: string;
              detail: string;
              howItUnitesWithUserIdea: string;
              selected: boolean;
            }>(active.aiEnhancements).length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {safeArr<{
                  id: string;
                  title: string;
                  category: string;
                  detail: string;
                  howItUnitesWithUserIdea: string;
                  selected: boolean;
                }>(active.aiEnhancements).map((enh) => (
                  <div
                    key={enh.id}
                    className={`p-3.5 rounded-xl border space-y-1.5 transition ${
                      enh.selected
                        ? "bg-slate-900/90 border-emerald-500/40"
                        : "bg-slate-950/50 border-slate-800 opacity-60"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <label className="flex items-start gap-2 cursor-pointer text-xs font-bold text-white">
                        <input
                          type="checkbox"
                          checked={enh.selected}
                          onChange={() => {
                            const next = (active.aiEnhancements || []).map((x) =>
                              x.id === enh.id ? { ...x, selected: !x.selected } : x
                            );
                            patchActive({ aiEnhancements: next });
                          }}
                          className="mt-0.5 accent-emerald-500"
                        />
                        <span>{safeText(enh.title)}</span>
                      </label>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 shrink-0">
                        {safeText(enh.category)}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-300">{safeText(enh.detail)}</p>
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-[10px] text-emerald-300/90">
                        ✦ {safeText(enh.howItUnitesWithUserIdea)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setChatContext(`Cadangan AI: ${enh.title}`)}
                        className="text-[10px] text-indigo-300 hover:underline cursor-pointer shrink-0"
                      >
                        💬 Tanya AI
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 3-Column Severity Board */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {(
              [
                { level: "HIGH", title: "Masalah Paling Tinggi (≥ 70)", border: "border-rose-500/40", badge: "bg-rose-500/20 text-rose-300" },
                { level: "MEDIUM", title: "Masalah Sederhana (40–69)", border: "border-amber-500/40", badge: "bg-amber-500/20 text-amber-300" },
                { level: "LOW", title: "Masalah Rendah (< 40)", border: "border-emerald-500/40", badge: "bg-emerald-500/20 text-emerald-300" },
              ] as const
            ).map((col) => {
              const list = active.problems.filter((p) => p.severity === col.level);
              return (
                <div key={col.level} className={`rounded-2xl bg-[#0f172a] border ${col.border} p-4 space-y-3`}>
                  <div className="flex items-center justify-between">
                    <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${col.badge}`}>
                      {col.title}
                    </span>
                    <span className="text-xs text-slate-400">{list.length}</span>
                  </div>
                  {list.length === 0 ? (
                    <p className="text-xs text-slate-500">Tiada masalah dalam tahap ini.</p>
                  ) : (
                    list.map((p) => (
                      <div
                        key={p.id}
                        className={`p-3 rounded-xl border space-y-1.5 ${
                          p.selected
                            ? "bg-slate-900 border-slate-700"
                            : "bg-slate-950/50 border-slate-800 opacity-55"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <label className="flex items-start gap-2 cursor-pointer text-xs font-semibold text-white">
                            <input
                              type="checkbox"
                              checked={p.selected}
                              onChange={() => handleToggleProblem(p.id)}
                              className="mt-0.5 accent-indigo-500"
                            />
                            <span>{p.title}</span>
                          </label>
                          <span className="text-[11px] font-bold text-indigo-300 shrink-0">
                            {p.severityScore}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400">{p.impact}</p>
                        <div className="flex items-center justify-between pt-1">
                          <span className="text-[10px] text-slate-500">
                            {p.frequency} · Keyakinan: {p.confidence}
                          </span>
                          <button
                            type="button"
                            onClick={() => setChatContext(`Masalah: ${p.title}`)}
                            className="inline-flex items-center gap-1 text-[10px] text-indigo-300 hover:underline cursor-pointer"
                          >
                            <MessageCircle className="w-3 h-3" />
                            Tanya AI
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              );
            })}
          </div>

          {/* Costs + Platform Fit */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-2xl bg-[#0f172a] border border-slate-800 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white">
                  Anggaran Kos ({active.costs.currency} · {active.rate.type})
                </h3>
                <button
                  type="button"
                  onClick={() => setChatContext("Anggaran Kos Projek")}
                  className="text-[11px] text-indigo-300 hover:underline cursor-pointer"
                >
                  💬 Tanya AI tentang kos
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                  <div className="text-[10px] text-slate-400">Kos Bina MVP</div>
                  <div className="text-sm font-bold text-white mt-0.5">
                    {active.costs.currency} {active.costs.totalBuildExpected.toLocaleString()}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                  <div className="text-[10px] text-slate-400">Operasi / Bulan</div>
                  <div className="text-sm font-bold text-sky-300 mt-0.5">
                    {active.costs.currency} {active.costs.totalMonthlyExpected.toLocaleString()}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                  <div className="text-[10px] text-slate-400">Kos Masalah/Bln</div>
                  <div className="text-sm font-bold text-emerald-300 mt-0.5">
                    {active.costs.currency} {active.costs.userPainCostMonthly.toLocaleString()}
                  </div>
                </div>
              </div>
              <div className="space-y-1.5 text-xs">
                {active.costs.buildCost.map((c) => (
                  <div key={c.item} className="flex justify-between text-slate-300 border-b border-slate-800/60 pb-1">
                    <span>{c.item} ({c.hours}j)</span>
                    <span className="font-mono text-slate-200">
                      {active.costs.currency} {c.expected.toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-amber-300/90">
                * {active.costs.assumptions.join(" ")}
              </p>
            </div>

            <div className="rounded-2xl bg-[#0f172a] border border-slate-800 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white">Kesesuaian Platform (App vs Web vs PWA)</h3>
                <button
                  type="button"
                  onClick={() => setChatContext("Kesesuaian Platform App/Web")}
                  className="text-[11px] text-indigo-300 hover:underline cursor-pointer"
                >
                  💬 Tanya AI
                </button>
              </div>
              <div className="space-y-2">
                {active.platformFit.options.map((opt) => {
                  const isRec = opt.platform === active.platformFit.recommended;
                  return (
                    <div
                      key={opt.platform}
                      className={`p-3 rounded-xl border space-y-1 ${
                        isRec
                          ? "bg-emerald-500/10 border-emerald-500/40"
                          : "bg-slate-900/70 border-slate-800"
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-white">
                          {opt.label}{" "}
                          {isRec && (
                            <span className="ml-1 text-[10px] px-2 py-0.5 rounded-full bg-emerald-600 text-white">
                              Disyorkan
                            </span>
                          )}
                        </span>
                        <span className="font-bold text-indigo-300">{opt.score}/100</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                        <div className="h-full bg-indigo-500" style={{ width: `${opt.score}%` }} />
                      </div>
                      <div className="text-[11px] text-slate-400">{opt.reasons[0]}</div>
                    </div>
                  );
                })}
              </div>
              <p className="text-[11px] text-sky-300">
                <strong>Laluan Naik Taraf:</strong> {active.platformFit.upgradePath}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap justify-end gap-3">
            <button
              type="button"
              onClick={() => setStep(3)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-white cursor-pointer"
            >
              <Sliders className="w-4 h-4" />
              Tak Setuju? Ubah Suai Mengikut Kehendak Saya
            </button>
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => handleRunAnalysis(false)}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white cursor-pointer"
            >
              {busy === "ANALYZE" ? <RefreshCw className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" />}
              Setuju → Jana Analisis Tersuai
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: PANEL UBAH SUAI PENGGUNA */}
      {step === 3 && active && (
        <div className="rounded-2xl bg-[#0f172a] border border-slate-800 p-5 sm:p-6 space-y-5">
          <h3 className="text-base font-bold text-white">Ubah Suai Projek Mengikut Kehendak Anda</h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs text-slate-300 mb-1">Paksa Platform Pilihan</label>
              <select
                value={active.customization.platformOverride || active.platformFit.recommended}
                onChange={(e) =>
                  patchActive({ customization: { platformOverride: e.target.value as PlatformChoice } })
                }
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
              >
                <option value="PWA">PWA (Web Boleh Pasang di Telefon)</option>
                <option value="WEB_APP">Web App</option>
                <option value="NATIVE_APP">Mobile App Natif (iOS &amp; Android)</option>
                <option value="BOTH">Kedua-dua (Web Admin + Mobile App)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-slate-300 mb-1">Templat Timbunan Kod</label>
              <select
                value={active.customization.stackTemplate}
                onChange={(e) =>
                  patchActive({ customization: { stackTemplate: e.target.value as TechStackTemplate } })
                }
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
              >
                <option value="NEXTJS">Next.js + TypeScript + Tailwind (Lalai)</option>
                <option value="REACT_NATIVE_EXPO">React Native + Expo (App Natif)</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs text-slate-300 mb-1">Bajet Maks ({active.market.currency})</label>
                <input
                  type="number"
                  value={active.customization.maxBudget ?? ""}
                  onChange={(e) =>
                    patchActive({
                      customization: { maxBudget: e.target.value ? Number(e.target.value) : null },
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Tempoh (Minggu)</label>
                <input
                  type="number"
                  min={1}
                  max={52}
                  value={active.customization.timelineWeeks}
                  onChange={(e) =>
                    patchActive({ customization: { timelineWeeks: Number(e.target.value) } })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                />
              </div>
            </div>
          </div>

          {/* Add Own Problem */}
          <form onSubmit={handleAddUserProblem} className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2">
            <div className="text-xs font-semibold text-indigo-300">+ Tambah Masalah Anda Sendiri</div>
            <div className="flex flex-wrap gap-2">
              <input
                value={newProbTitle}
                onChange={(e) => setNewProbTitle(e.target.value)}
                placeholder="Tulis masalah yang anda kenal pasti sendiri..."
                className="flex-1 min-w-[200px] px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
              />
              <select
                value={newProbSev}
                onChange={(e) => setNewProbSev(e.target.value as SeverityLevel)}
                className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
              >
                <option value="HIGH">Tahap: TINGGI</option>
                <option value="MEDIUM">Tahap: SEDERHANA</option>
                <option value="LOW">Tahap: RENDAH</option>
              </select>
              <button
                type="submit"
                className="px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white cursor-pointer"
              >
                Tambah
              </button>
            </div>
          </form>

          {/* Adjust severity per problem */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-300">Pilih &amp; Laras Tahap Keterukan Masalah</div>
            {active.problems.map((p) => (
              <div key={p.id} className="p-2.5 rounded-xl bg-slate-900/70 border border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                <label className="flex items-center gap-2 cursor-pointer text-slate-200">
                  <input
                    type="checkbox"
                    checked={p.selected}
                    onChange={() => handleToggleProblem(p.id)}
                    className="accent-indigo-500"
                  />
                  <span>{p.title}</span>
                </label>
                <select
                  value={p.severity}
                  onChange={(e) => handleChangeSeverity(p.id, e.target.value as SeverityLevel)}
                  className="px-2 py-1 rounded bg-slate-950 border border-slate-700 text-[11px] text-white"
                >
                  <option value="HIGH">TINGGI</option>
                  <option value="MEDIUM">SEDERHANA</option>
                  <option value="LOW">RENDAH</option>
                </select>
              </div>
            ))}
          </div>

          {/* Must-have & Excluded Features */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <div className="text-xs font-semibold text-emerald-300">Ciri Wajib Tambahan</div>
              <div className="flex gap-2">
                <input
                  value={newMustFeature}
                  onChange={(e) => setNewMustFeature(e.target.value)}
                  placeholder="cth: Peringatan WhatsApp automatik"
                  className="flex-1 px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newMustFeature.trim()) return;
                    patchActive({
                      customization: {
                        mustHaveFeatures: [...active.customization.mustHaveFeatures, newMustFeature.trim()],
                      },
                    });
                    setNewMustFeature("");
                  }}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 text-xs text-white cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {active.customization.mustHaveFeatures.map((f, i) => (
                  <span key={i} className="text-[11px] px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                    {f}
                  </span>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-rose-300">Ciri Tidak Mahu (Dikecualikan)</div>
              <div className="flex gap-2">
                <input
                  value={newExclFeature}
                  onChange={(e) => setNewExclFeature(e.target.value)}
                  placeholder="cth: Tiada aplikasi iOS dahulu"
                  className="flex-1 px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newExclFeature.trim()) return;
                    patchActive({
                      customization: {
                        excludedFeatures: [...active.customization.excludedFeatures, newExclFeature.trim()],
                      },
                    });
                    setNewExclFeature("");
                  }}
                  className="px-3 py-1.5 rounded-lg bg-rose-600 text-xs text-white cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {active.customization.excludedFeatures.map((f, i) => (
                  <span key={i} className="text-[11px] px-2.5 py-0.5 rounded-full bg-rose-500/15 text-rose-300 border border-rose-500/30">
                    {f}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => handleRunAnalysis(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-xs font-bold text-white cursor-pointer"
            >
              {busy ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              Jana Analisis Tersuai + Pelan Projek Lengkap (ZIP)
            </button>
          </div>
        </div>
      )}

      {/* STEP 4: ANALISIS TERSUAI AI */}
      {step === 4 && active && (
        <div className="space-y-4">
          {!active.analysis ? (
            <div className="rounded-2xl bg-[#0f172a] border border-slate-800 p-6 text-center space-y-3">
              <p className="text-sm text-slate-300">Belum ada analisis tersuai lagi.</p>
              <button
                type="button"
                onClick={() => handleRunAnalysis(false)}
                className="px-4 py-2 rounded-xl bg-indigo-600 text-xs font-bold text-white cursor-pointer"
              >
                Jana Analisis Tersuai Sekarang
              </button>
            </div>
          ) : (
            <div className="rounded-2xl bg-[#0f172a] border border-slate-800 p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-white">Analisis Tersuai Projek Anda</h3>
                  <p className="text-xs text-slate-300 mt-1">{active.analysis.executiveSummary}</p>
                </div>
                <div className="px-4 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-center">
                  <div className="text-[10px] text-emerald-300 uppercase font-bold">Skor Kesesuaian</div>
                  <div className="text-xl font-bold text-white">{active.analysis.fitScore}/100</div>
                </div>
              </div>

              {active.analysis.finalCostSummary.overBudget && (
                <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/40 text-xs text-amber-200">
                  <strong>⚠ Amaran Bajet:</strong> {active.analysis.finalCostSummary.budgetAdvice}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-1.5">
                  <div className="font-bold text-emerald-400">Ciri Wajib (MVP)</div>
                  <ul className="list-disc list-inside text-slate-200 space-y-1">
                    {safeArr<unknown>(active.analysis.features?.must).map((f, i) => <li key={i}>{safeText(f)}</li>)}
                  </ul>
                </div>
                <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-1.5">
                  <div className="font-bold text-sky-400">Bagus Ada (Should)</div>
                  <ul className="list-disc list-inside text-slate-300 space-y-1">
                    {safeArr<unknown>(active.analysis.features?.should).map((f, i) => <li key={i}>{safeText(f)}</li>)}
                  </ul>
                </div>
                <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-1.5">
                  <div className="font-bold text-slate-400">Fasa 2 (Later)</div>
                  <ul className="list-disc list-inside text-slate-400 space-y-1">
                    {safeArr<unknown>(active.analysis.features?.later).map((f, i) => <li key={i}>{safeText(f)}</li>)}
                  </ul>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-2">
                  <div className="font-bold text-indigo-300">Pelan Mingguan &amp; Model Harga</div>
                  {safeArr<{ week?: unknown; focus?: unknown; deliverable?: unknown }>(active.analysis.weeklyPlan).map((w, i) => (
                    <div key={i} className="text-slate-300">
                      <strong>{safeText(w.week)}:</strong> {safeText(w.focus)} → <span className="text-slate-400">{safeText(w.deliverable)}</span>
                    </div>
                  ))}
                  <div className="pt-2 text-emerald-300">
                    <strong>Harga Dicadangkan:</strong> {safeText(active.analysis.pricingModel)}
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-2">
                  <div className="font-bold text-amber-300">Risiko &amp; Mitigasi</div>
                  {safeArr<{ level?: unknown; title?: unknown; mitigation?: unknown }>(active.analysis.risks).map((r, i) => (
                    <div key={i} className="text-slate-300">
                      <span className="font-bold text-rose-300">[{safeText(r.level)}]</span> {safeText(r.title)} —{" "}
                      <span className="text-slate-400">{safeText(r.mitigation)}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={handleRunBlueprint}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-xs font-bold text-white cursor-pointer"
                >
                  {busy === "BLUEPRINT" ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Map className="w-4 h-4" />}
                  Bina Pelan Projek Lengkap + Peta Lokasi Dashboard &amp; ZIP
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* STEP 5: PELAN PROJEK LENGKAP + PETA LOKASI + SEMAKAN KELENGKAPAN + MUAT TURUN ZIP */}
      {step === 5 && active && (
        <div className="space-y-5">
          {/* Readiness Check + Download Starter Kit ZIP */}
          {readiness && (
            <div className="rounded-2xl bg-gradient-to-br from-emerald-950/50 via-[#0f172a] to-slate-950 border border-emerald-500/40 p-5 space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-bold uppercase text-emerald-300">
                    Semakan Kelengkapan Pelan: {readiness.percentage}%
                  </div>
                  <h3 className="text-lg font-bold text-white mt-0.5">
                    {readiness.ready
                      ? "Pelan Projek 100% Lengkap — Sedia Muat Turun Starter Kit ZIP!"
                      : "Beberapa bahagian belum lengkap — klik untuk AI lengkapkan"}
                  </h3>
                  <p className="text-xs text-slate-300 mt-0.5">
                    ZIP yang dimuat turun adalah <strong>100% neutral</strong> (tiada sebutan UIM) dan mengandungi{" "}
                    <code>AGENTS.md</code>, <code>PLAN.md</code>, <code>TASKS.md</code>, <code>docs/01–08</code>, skill{" "}
                    <code>build-from-plan</code>, serta rangka fail <code>scaffold/</code>.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2 shrink-0">
                  {!readiness.ready && (
                    <button
                      type="button"
                      disabled={busy !== null}
                      onClick={handleRunBlueprint}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-xs font-bold text-white cursor-pointer"
                    >
                      <Sparkles className="w-4 h-4" />
                      Biar AI Lengkapkan
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busy !== null}
                    onClick={() => handleDownload("zip")}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white cursor-pointer"
                  >
                    <FolderArchive className="w-4 h-4" />
                    {busy === "EXPORT_zip" ? "Menjana ZIP..." : "Muat Turun (.ZIP)"}
                  </button>
                  <button
                    type="button"
                    disabled={busy !== null}
                    onClick={() => handleDownload("pdf")}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-bold text-white cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    {busy === "EXPORT_pdf" ? "Menjana PDF..." : "Muat Turun (.PDF)"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownload("md")}
                    className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    .MD
                  </button>
                  <button
                    type="button"
                    onClick={() => handleConvertToProject("EXECUTE", true)}
                    disabled={busy !== null}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 hover:from-indigo-500 hover:to-fuchsia-500 text-xs font-bold text-white shadow-lg shadow-indigo-950/60 cursor-pointer"
                  >
                    {busy === "AUTO_CONVERT" ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <Sparkles className="w-4 h-4" />
                    )}
                    {busy === "AUTO_CONVERT"
                      ? "Menghantar & Memulakan Auto AI..."
                      : "⚡ Auto AI Bina & Jalankan Semua Ke Studio Projek"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleConvertToProject("PLAN", false)}
                    disabled={busy !== null}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
                  >
                    <Rocket className="w-3.5 h-3.5" />
                    Susun Pelan Dulu
                  </button>
                  <button
                    type="button"
                    onClick={() => handleConvertToProject("STORYBOARD", false)}
                    disabled={busy !== null}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-xs font-semibold text-white cursor-pointer"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    Skrin Visual
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {readiness.items.map((item) => (
                  <div
                    key={item.key}
                    className={`p-2.5 rounded-xl border text-xs flex items-start gap-2 ${
                      item.passed
                        ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-200"
                        : "bg-slate-900 border-slate-800 text-slate-400"
                    }`}
                  >
                    <CheckCircle2 className={`w-4 h-4 shrink-0 mt-0.5 ${item.passed ? "text-emerald-400" : "text-slate-600"}`} />
                    <div>
                      <div className="font-semibold">{item.label}</div>
                      <div className="text-[10px] opacity-80">{item.detail}</div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Copy Starter Prompt Box */}
              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-indigo-300">
                    Langkah Selepas Muat Turun: Ekstrak ZIP → Buka Folder Dalam Antigravity → Tampal Arahan Ini:
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(starterPrompt);
                      setCopiedPrompt(true);
                      setTimeout(() => setCopiedPrompt(false), 1800);
                    }}
                    className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-lg bg-indigo-600 text-white cursor-pointer shrink-0"
                  >
                    {copiedPrompt ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    {copiedPrompt ? "Disalin!" : "Salin Arahan"}
                  </button>
                </div>
                <p className="text-xs font-mono text-slate-200">{starterPrompt}</p>
              </div>
            </div>
          )}

          {/* Live Clickable Interactive Prototype (Built from User's Own Idea) */}
          <InteractivePrototypeStudio
            discovery={active}
            designPresetId={designPresetId}
            onSelectPreset={setDesignPresetId}
            onUpdateSitemap={async (nextSitemap) => {
              if (!active.blueprint) return;
              await patchActive({
                blueprint: { ...active.blueprint, sitemap: nextSitemap },
              });
            }}
          />

          {/* Master Big Map for Further Development Handoff */}
          <MasterBigMap discovery={active} />

          {/* Sitemap & Dashboard Location Map */}
          {active.blueprint && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="rounded-2xl bg-[#0f172a] border border-slate-800 p-5 space-y-3">
                <div className="flex items-center gap-2 text-sm font-bold text-white">
                  <Map className="w-4 h-4 text-indigo-400" />
                  Peta Lokasi Skrin → Laluan → Fail
                </div>
                <div className="space-y-2">
                  {safeArr<{ screenName?: unknown; route?: unknown; filePath?: unknown; layoutNotes?: unknown }>(active.blueprint.sitemap).map((r, idx) => (
                    <div key={`${safeText(r.route)}-${idx}`} className="p-3 rounded-xl bg-slate-900/70 border border-slate-800 text-xs space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-white">{safeText(r.screenName)}</span>
                        <span className="font-mono text-emerald-300">{safeText(r.route)}</span>
                      </div>
                      <div className="font-mono text-[11px] text-sky-300">{safeText(r.filePath)}</div>
                      <div className="text-[11px] text-slate-400">{safeText(r.layoutNotes)}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl bg-[#0f172a] border border-slate-800 p-5 space-y-3">
                <div className="flex items-center gap-2 text-sm font-bold text-white">
                  <Layers className="w-4 h-4 text-emerald-400" />
                  Susun Atur Dashboard &amp; Tugasan Ejen (TASKS.md)
                </div>
                <div className="text-xs text-sky-300 bg-sky-500/10 border border-sky-500/30 rounded-lg p-2.5">
                  <strong>Navigasi:</strong> {safeText(active.blueprint.dashboardLayout?.navigationStyle)}
                </div>
                <div className="space-y-1.5">
                  {safeArr<{ name?: unknown; location?: unknown; componentFile?: unknown; purpose?: unknown }>(active.blueprint.dashboardLayout?.widgets).map((w, i) => (
                    <div key={i} className="p-2.5 rounded-lg bg-slate-900/70 border border-slate-800 text-xs">
                      <div className="font-bold text-white">{safeText(w.name)} <span className="text-slate-400 font-normal">({safeText(w.location)})</span></div>
                      <div className="font-mono text-[10px] text-indigo-300">{safeText(w.componentFile)}</div>
                      <div className="text-[11px] text-slate-400">{safeText(w.purpose)}</div>
                    </div>
                  ))}
                </div>
                <div className="pt-2 border-t border-slate-800 space-y-1.5">
                  <div className="text-xs font-bold text-amber-300">Tugasan Ejen ({safeArr(active.blueprint.tasks).length} tugasan)</div>
                  {safeArr<{ id?: unknown; title?: unknown }>(active.blueprint.tasks).map((t, i) => (
                    <div key={i} className="text-xs text-slate-300">
                      <span className="font-mono font-bold text-emerald-300">{safeText(t.id)}</span>: {safeText(t.title)}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* PETI MESEJ AI (Tersedia pada Langkah 2–5) */}
      {active && step >= 2 && (
        <DiscoveryChatPanel
          discovery={active}
          contextTag={chatContext}
          onClearContext={() => setChatContext(null)}
          onSendMessage={handleSendChat}
          onHandleChange={handleChatChange}
          onAddNoteToPlan={handleAddChatNoteToPlan}
          onProceedToStudioFull={() => handleConvertToProject("EXECUTE", true)}
          onRestoreVersion={(v) => patchActive({ restoreVersion: v })}
          sending={busy === "CHAT"}
          proceeding={busy === "AUTO_CONVERT"}
        />
      )}
    </div>
  );
}
