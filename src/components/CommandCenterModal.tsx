"use client";

import React, { useEffect, useState } from "react";
import {
  BookmarkPlus,
  Copy,
  Play,
  RefreshCw,
  Terminal,
  Trash2,
  X,
  Check,
  Wand2,
  Rocket,
  Sparkles,
  Link2,
} from "lucide-react";
import type {
  BuiltInCommand,
  CommandExecutionResult,
} from "@/lib/commands";
import type { CustomSkill } from "@/lib/skills-store";
import type { UimProject } from "@/types/uim";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  activeProjectTitle?: string;
  activeDiscoveryTitle?: string;
  onSendToDiscovery?: (ideaTitle: string) => void;
  onCreateProjectFromCommand?: (project: UimProject) => void;
}

export default function CommandCenterModal({
  isOpen,
  onClose,
  activeProjectTitle,
  activeDiscoveryTitle,
  onSendToDiscovery,
  onCreateProjectFromCommand,
}: Props) {
  const [creatingProj, setCreatingProj] = useState(false);
  const [builtIn, setBuiltIn] = useState<BuiltInCommand[]>([]);
  const [templates, setTemplates] = useState<{ label: string; prompt: string }[]>([]);
  const [customSkills, setCustomSkills] = useState<CustomSkill[]>([]);
  const [tab, setTab] = useState<"RUN" | "GUIDE" | "CREATE_SKILL">("RUN");

  const [prompt, setPrompt] = useState("/auto-skill-dispatcher ");
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<CommandExecutionResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copiedPrompt, setCopiedPrompt] = useState<string | null>(null);

  // Save custom skill form
  const [skillCmd, setSkillCmd] = useState("/my-workflow");
  const [skillName, setSkillName] = useState("");
  const [skillDesc, setSkillDesc] = useState("");
  const [skillInst, setSkillInst] = useState("");
  const [savingSkill, setSavingSkill] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    fetch("/api/skills")
      .then((r) => r.json())
      .then((data) => {
        setBuiltIn(data.builtInCommands || []);
        setTemplates(data.templates || []);
        setCustomSkills(data.customSkills || []);
      })
      .catch(() => {});
  }, [isOpen]);

  if (!isOpen) return null;

  function insertCommand(cmd: string) {
    setPrompt((prev) => {
      if (prev.includes(cmd)) return prev;
      return `${cmd} ${prev.trim()}`.trim() + " ";
    });
    setTab("RUN");
  }

  async function handleRun(e: React.FormEvent) {
    e.preventDefault();
    if (!prompt.trim()) return;
    setError(null);
    setRunning(true);
    try {
      const res = await fetch("/api/commands", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, activeProjectTitle }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menjalankan arahan");
      setResult(data.result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ralat tidak dijangka");
    } finally {
      setRunning(false);
    }
  }

  async function handleSaveSkill(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSavingSkill(true);
    try {
      const res = await fetch("/api/skills", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          command: skillCmd,
          name: skillName,
          description: skillDesc,
          instructions: skillInst,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menyimpan skill");
      setCustomSkills(data.customSkills || []);
      setSkillCmd("/my-workflow");
      setSkillName("");
      setSkillDesc("");
      setSkillInst("");
      setTab("RUN");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ralat menyimpan skill");
    } finally {
      setSavingSkill(false);
    }
  }

  async function handleDeleteSkill(id: string) {
    const res = await fetch(`/api/skills?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    const data = await res.json();
    if (res.ok) setCustomSkills(data.customSkills || []);
  }

  function copyText(text: string) {
    navigator.clipboard?.writeText(text);
    setCopiedPrompt(text);
    setTimeout(() => setCopiedPrompt(null), 1500);
  }

  async function handlePromoteToProject() {
    if (!result || creatingProj) return;
    setError(null);
    setCreatingProj(true);
    try {
      const cleanTitle =
        prompt.replace(/\/[a-zA-Z0-9_-]+/g, "").trim().slice(0, 70) ||
        activeDiscoveryTitle ||
        "Projek Dari Command Center";
      const problemDesc = `${result.summary} ${result.sections
        .slice(0, 2)
        .map((s) => `${s.heading}: ${s.items.slice(0, 2).join("; ")}`)
        .join(" | ")}`;

      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: cleanTitle,
          problemStatement: problemDesc.slice(0, 400),
          targetUsers: "Pengguna sasaran projek",
          budgetAmount: 6000,
          budgetCurrency: "MYR",
          timelineWeeks: 6,
          desiredOutcome: result.summary.slice(0, 200),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal mencipta projek");
      onCreateProjectFromCommand?.(data.project);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ralat mencipta projek");
    } finally {
      setCreatingProj(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full max-w-4xl max-h-[92vh] bg-[#0f172a] border border-slate-700 rounded-t-2xl sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-6 py-3.5 border-b border-slate-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-8 w-8 rounded-lg bg-indigo-600/20 border border-indigo-500/40 flex items-center justify-center text-indigo-400 shrink-0">
              <Terminal className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-semibold text-white truncate">
                Pusat Arahan &amp; Skill Dispatcher (`/plan`, `/grill-me`, `/teamwork`)
              </h2>
              <p className="text-[11px] text-slate-400 truncate">
                Terhubung terus dengan:{" "}
                <span className="text-emerald-300 font-medium">
                  {activeDiscoveryTitle || activeProjectTitle || "Sedia Cipta Projek / Discovery Baharu"}
                </span>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Tutup"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-4 sm:px-6 pt-3 border-b border-slate-800 flex gap-2 overflow-x-auto">
          {[
            { id: "RUN", label: "Jalankan Arahan" },
            { id: "GUIDE", label: "Senarai Skill & Templat" },
            { id: "CREATE_SKILL", label: `+ Simpan Skill Baru (${customSkills.length})` },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id as typeof tab)}
              className={`px-3 py-2 text-xs font-medium border-b-2 transition whitespace-nowrap cursor-pointer ${
                tab === t.id
                  ? "border-indigo-400 text-indigo-300"
                  : "border-transparent text-slate-400 hover:text-slate-200"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {error && (
            <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/40 text-xs text-rose-200">
              {error}
            </div>
          )}

          {tab === "RUN" && (
            <>
              {/* Quick Slash Command Pills */}
              <div className="space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Klik Untuk Tambah Arahan / Skill
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {builtIn.map((c) => (
                    <button
                      key={c.command}
                      type="button"
                      onClick={() => insertCommand(c.command)}
                      title={c.description}
                      className={`text-xs px-2.5 py-1 rounded-full border transition cursor-pointer ${
                        c.category === "DISPATCHER"
                          ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/25"
                          : c.category === "SLASH_COMMAND"
                          ? "bg-indigo-500/15 border-indigo-500/40 text-indigo-300 hover:bg-indigo-500/25"
                          : "bg-slate-800 border-slate-700 text-slate-200 hover:border-slate-500"
                      }`}
                    >
                      {c.command}
                    </button>
                  ))}
                  {customSkills.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => insertCommand(s.command)}
                      title={s.description}
                      className="text-xs px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-500/40 text-amber-300 hover:bg-amber-500/25 transition cursor-pointer"
                    >
                      ★ {s.command}
                    </button>
                  ))}
                </div>
              </div>

              {/* Prompt Form */}
              <form onSubmit={handleRun} className="space-y-3">
                <textarea
                  rows={3}
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="/plan /auto-skill-dispatcher Saya mahu bina aplikasi..."
                  className="w-full p-3 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white font-mono focus:outline-none focus:border-indigo-500"
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    {templates.slice(0, 3).map((tpl) => (
                      <button
                        key={tpl.label}
                        type="button"
                        onClick={() => setPrompt(tpl.prompt)}
                        className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 cursor-pointer"
                      >
                        Templat: {tpl.label}
                      </button>
                    ))}
                  </div>
                  <button
                    type="submit"
                    disabled={running}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-sm font-medium text-white cursor-pointer"
                  >
                    {running ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <Play className="w-4 h-4" />
                    )}
                    {running ? "Memproses Dispatcher..." : "Jalankan Arahan"}
                  </button>
                </div>
              </form>

              {/* Result Output */}
              {result && (
                <div className="p-4 sm:p-5 rounded-xl bg-slate-950/80 border border-indigo-500/30 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Wand2 className="w-4 h-4 text-indigo-400" />
                      {result.selectedSkills.map((sk) => (
                        <span
                          key={sk}
                          className="text-[11px] font-semibold px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300"
                        >
                          {sk}
                        </span>
                      ))}
                    </div>
                    <span className="text-[11px] text-emerald-300">{result.mode}</span>
                  </div>

                  <p className="text-sm text-slate-100">{result.summary}</p>

                  <div className="space-y-3">
                    {result.sections.map((sec, idx) => (
                      <div
                        key={idx}
                        className="p-3.5 rounded-lg bg-slate-900/70 border border-slate-800 space-y-1.5"
                      >
                        <div className="text-xs font-semibold text-indigo-300">{sec.heading}</div>
                        <ul className="list-disc list-inside text-xs text-slate-200 space-y-1">
                          {sec.items.map((item, i) => (
                            <li key={i}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-800">
                    <div className="inline-flex items-center gap-1.5 text-[11px] text-emerald-300 font-semibold">
                      <Link2 className="w-3.5 h-3.5" />
                      Sambungkan Hasil Ini Terus Ke Projek:
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {onSendToDiscovery && (
                        <button
                          type="button"
                          onClick={() => {
                            const cleanTitle =
                              prompt.replace(/\/[a-zA-Z0-9_-]+/g, "").trim().slice(0, 80) ||
                              result.summary.slice(0, 80);
                            onSendToDiscovery(cleanTitle);
                            onClose();
                          }}
                          className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/35 border border-emerald-500/40 text-emerald-200 font-semibold cursor-pointer"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          Hantar Ke Idea Discovery
                        </button>
                      )}
                      {onCreateProjectFromCommand && (
                        <button
                          type="button"
                          disabled={creatingProj}
                          onClick={handlePromoteToProject}
                          className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold cursor-pointer"
                        >
                          <Rocket className="w-3.5 h-3.5" />
                          {creatingProj ? "Mencipta Projek..." : "Cipta Projek (Zon 1–4)"}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setPrompt(result.recommendedNextCommand)}
                        className="text-xs px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-indigo-300 cursor-pointer"
                      >
                        Guna Cadangan Seterusnya
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          {tab === "GUIDE" && (
            <div className="space-y-5">
              <div>
                <h3 className="text-xs font-semibold uppercase text-slate-400 mb-2">
                  Semua Arahan &amp; Skill Tersedia
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {builtIn.map((c) => (
                    <div
                      key={c.command}
                      className="p-3 rounded-xl bg-slate-900/70 border border-slate-800 flex flex-col justify-between gap-2"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-bold text-indigo-300">{c.command}</span>
                          <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-400">
                            {c.category}
                          </span>
                        </div>
                        <p className="text-xs text-slate-300 mt-1">{c.description}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => insertCommand(c.command)}
                        className="self-start text-[11px] text-indigo-400 hover:underline cursor-pointer"
                      >
                        + Masukkan ke Command Bar
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-xs font-semibold uppercase text-slate-400 mb-2">
                  Templat Arahan Siap-Guna (Salin / Terus Guna)
                </h3>
                <div className="space-y-2.5">
                  {templates.map((tpl) => (
                    <div
                      key={tpl.label}
                      className="p-3.5 rounded-xl bg-slate-900/70 border border-slate-800 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-white">{tpl.label}</span>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => copyText(tpl.prompt)}
                            className="inline-flex items-center gap-1 text-[11px] px-2 py-1 rounded bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
                          >
                            {copiedPrompt === tpl.prompt ? (
                              <Check className="w-3 h-3 text-emerald-400" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                            Salin
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setPrompt(tpl.prompt);
                              setTab("RUN");
                            }}
                            className="text-[11px] px-2.5 py-1 rounded bg-indigo-600 text-white cursor-pointer"
                          >
                            Guna
                          </button>
                        </div>
                      </div>
                      <p className="text-xs font-mono text-slate-300 bg-slate-950/70 p-2.5 rounded-lg border border-slate-800">
                        {tpl.prompt}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === "CREATE_SKILL" && (
            <div className="space-y-5">
              <form onSubmit={handleSaveSkill} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-300 mb-1">Arahan Slash (cth: /sop-kilang)</label>
                    <input
                      required
                      value={skillCmd}
                      onChange={(e) => setSkillCmd(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm font-mono text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-300 mb-1">Nama Skill</label>
                    <input
                      required
                      value={skillName}
                      onChange={(e) => setSkillName(e.target.value)}
                      placeholder="cth: Penjana SOP Kilang"
                      className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Penerangan Ringkas</label>
                  <input
                    required
                    value={skillDesc}
                    onChange={(e) => setSkillDesc(e.target.value)}
                    placeholder="Bila skill ini patut digunakan?"
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Langkah Aliran Kerja (Arahan Skill)</label>
                  <textarea
                    required
                    rows={4}
                    value={skillInst}
                    onChange={(e) => setSkillInst(e.target.value)}
                    placeholder="1. Semak masalah...\n2. Hasilkan format jadual...\n3. Sediakan senarai semak kualiti..."
                    className="w-full p-3 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white"
                  />
                </div>
                <button
                  type="submit"
                  disabled={savingSkill}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-sm font-medium text-white cursor-pointer"
                >
                  <BookmarkPlus className="w-4 h-4" />
                  {savingSkill ? "Menyimpan..." : "Simpan Aliran Kerja Sebagai Skill Baru"}
                </button>
              </form>

              {customSkills.length > 0 && (
                <div className="space-y-2 pt-3 border-t border-slate-800">
                  <div className="text-xs font-semibold uppercase text-slate-400">
                    Skill Tersuai Anda ({customSkills.length})
                  </div>
                  {customSkills.map((s) => (
                    <div
                      key={s.id}
                      className="p-3 rounded-xl bg-slate-900/70 border border-slate-800 flex items-start justify-between gap-3"
                    >
                      <div>
                        <div className="font-mono text-xs font-bold text-amber-300">
                          {s.command} <span className="font-sans text-slate-200">— {s.name}</span>
                        </div>
                        <p className="text-xs text-slate-400 mt-0.5">{s.description}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteSkill(s.id)}
                        className="text-slate-500 hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
