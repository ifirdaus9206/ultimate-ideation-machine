"use client";

import React from "react";
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Rocket,
  ShieldCheck,
  Sliders,
  Users,
} from "lucide-react";
import {
  STAGE_META,
  type PipelineStage,
  type WorkflowPlan,
  type WorkflowStepConfig,
} from "@/types/uim";

interface Props {
  plan: WorkflowPlan;
  completedStages: PipelineStage[];
  onChange: (nextPlan: WorkflowPlan) => void;
  onDispatch: () => void;
  saving?: boolean;
}

export default function WorkflowComposer({
  plan,
  completedStages,
  onChange,
  onDispatch,
  saving,
}: Props) {
  const activeCount = plan.steps.filter((s) => s.enabled).length;
  const gateCount = plan.steps.filter((s) => s.enabled && s.requireApproval).length;

  function moveStep(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= plan.steps.length) return;
    const next = [...plan.steps];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    onChange({ ...plan, steps: next });
  }

  function updateStep(index: number, patch: Partial<WorkflowStepConfig>) {
    const next = plan.steps.map((step, i) => (i === index ? { ...step, ...patch } : step));
    onChange({ ...plan, steps: next });
  }

  function applyPreset(preset: "FULL" | "RESEARCH_ONLY" | "FAST_MVP") {
    const allowedMap: Record<typeof preset, PipelineStage[]> = {
      FULL: plan.steps.map((s) => s.stage),
      RESEARCH_ONLY: ["PROBLEM_INTAKE", "MARKET_RESEARCH", "IDEA_GENERATOR", "IDEA_EVALUATOR"],
      FAST_MVP: [
        "PROBLEM_INTAKE",
        "MARKET_RESEARCH",
        "IDEA_GENERATOR",
        "IDEA_EVALUATOR",
        "SOLUTION_ARCHITECT",
        "MVP_GENERATOR",
        "TESTING_AGENT",
      ],
    };
    const allowed = new Set(allowedMap[preset]);
    onChange({
      ...plan,
      steps: plan.steps.map((s) => ({ ...s, enabled: allowed.has(s.stage) })),
    });
  }

  return (
    <div className="space-y-5">
      {/* Top Hero Summary Card */}
      <div className="rounded-2xl bg-gradient-to-br from-indigo-950/70 via-slate-900/90 to-slate-950 border border-indigo-500/30 p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-300 bg-indigo-500/15 border border-indigo-500/30 px-2.5 py-0.5 rounded-full">
              <Sliders className="w-3.5 h-3.5" />
              Zon 1 · Susun Aliran Kerja Dulu (Pre-Flight Composer)
            </div>
            <h3 className="text-lg sm:text-xl font-bold text-white">
              Susun Urutan Ejen &amp; Pintu Kelulusan Sebelum Hantar Projek
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl">
              Ubah urutan langkah (`↑`/`↓`), aktif atau langkau mana-mana ejen, dan pilih titik berhenti
              untuk kelulusan manusia. Apabila susunan sudah mantap, tekan butang hantar kepada pasukan ejen.
            </p>
          </div>

          <button
            type="button"
            onClick={onDispatch}
            disabled={saving || activeCount === 0}
            className="w-full lg:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 disabled:opacity-50 text-sm font-semibold text-white shadow-lg shadow-indigo-900/40 transition cursor-pointer shrink-0"
          >
            <Rocket className="w-4 h-4" />
            {plan.status === "DISPATCHED"
              ? "Kemas Kini Pelan & Pergi Ke Bilik Kawalan"
              : "Kunci Pelan & Hantar Ke Pasukan Ejen"}
          </button>
        </div>

        {/* Presets & Metrics */}
        <div className="mt-4 pt-4 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
              Templat Susunan:
            </span>
            <button
              type="button"
              onClick={() => applyPreset("FULL")}
              className="text-xs px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 cursor-pointer"
            >
              Penuh 11 Lapisan
            </button>
            <button
              type="button"
              onClick={() => applyPreset("FAST_MVP")}
              className="text-xs px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 cursor-pointer"
            >
              Fokus MVP Pantas (L1–L7)
            </button>
            <button
              type="button"
              onClick={() => applyPreset("RESEARCH_ONLY")}
              className="text-xs px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 cursor-pointer"
            >
              Kajian &amp; Skor Sahaja (L1–L4)
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
              {activeCount} Ejen Aktif
            </span>
            <span className="px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
              {gateCount} Pintu Kelulusan
            </span>
            <select
              value={plan.executionMode}
              onChange={(e) =>
                onChange({
                  ...plan,
                  executionMode: e.target.value as WorkflowPlan["executionMode"],
                })
              }
              className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-200"
            >
              <option value="AUTO_WITH_GATES">Mod: Auto-Berperingkat (Berhenti di Kelulusan)</option>
              <option value="STEP_BY_STEP">Mod: Langkah Demi Langkah Manual</option>
            </select>
          </div>
        </div>
      </div>

      {/* Draggable/Reorderable Step Cards */}
      <div className="space-y-2.5">
        {plan.steps.map((step, idx) => {
          const meta = STAGE_META[step.stage];
          const isDone = completedStages.includes(step.stage);

          return (
            <div
              key={step.stage}
              className={`rounded-xl border p-3.5 sm:p-4 transition flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                step.enabled
                  ? "bg-[#0f172a]/90 border-slate-700/80 hover:border-indigo-500/40"
                  : "bg-slate-950/40 border-slate-800/60 opacity-55"
              }`}
            >
              <div className="flex items-start gap-3 min-w-0">
                <div
                  className={`h-8 w-8 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 ${
                    isDone
                      ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                      : step.enabled
                      ? "bg-indigo-500/20 text-indigo-300 border border-indigo-500/40"
                      : "bg-slate-800 text-slate-500"
                  }`}
                >
                  {isDone ? <CheckCircle2 className="w-4 h-4" /> : idx + 1}
                </div>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-sm text-white">{meta.label}</span>
                    <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-slate-800 text-sky-300 border border-slate-700">
                      <Users className="w-3 h-3" />
                      {step.assignedRole}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">{meta.description}</p>
                </div>
              </div>

              {/* Controls: Reorder, Approval Gate Toggle, Enable Toggle */}
              <div className="flex flex-wrap items-center gap-2 shrink-0 justify-end">
                <button
                  type="button"
                  onClick={() => updateStep(idx, { requireApproval: !step.requireApproval })}
                  disabled={!step.enabled}
                  className={`inline-flex items-center gap-1 text-[11px] px-2.5 py-1.5 rounded-lg border transition cursor-pointer ${
                    step.requireApproval && step.enabled
                      ? "bg-amber-500/15 border-amber-500/40 text-amber-300"
                      : "bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200"
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {step.requireApproval ? "Kelulusan: Wajib" : "Kelulusan: Auto"}
                </button>

                <button
                  type="button"
                  onClick={() => updateStep(idx, { enabled: !step.enabled })}
                  className={`text-[11px] font-semibold px-2.5 py-1.5 rounded-lg border transition cursor-pointer ${
                    step.enabled
                      ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                      : "bg-slate-900 border-slate-700 text-slate-400"
                  }`}
                >
                  {step.enabled ? "Aktif" : "Dilangkau"}
                </button>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => moveStep(idx, -1)}
                    disabled={idx === 0}
                    title="Naikkan urutan"
                    className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-30 border border-slate-700 text-slate-300 cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveStep(idx, 1)}
                    disabled={idx === plan.steps.length - 1}
                    title="Turunkan urutan"
                    className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-30 border border-slate-700 text-slate-300 cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
