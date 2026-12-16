"use client";

import React, { useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Monitor,
  Palette,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import {
  ANTI_SLOP_PRESETS,
  ANTI_SLOP_RULES_CHECKLIST,
  getPresetById,
  type AntiSlopPresetId,
} from "@/lib/anti-slop-design";
import type { IdeaDiscovery } from "@/types/discovery";

interface Props {
  discovery: IdeaDiscovery;
  designPresetId: AntiSlopPresetId;
  onSelectPreset: (id: AntiSlopPresetId) => void;
}

function safeText(v: unknown, fallback = ""): string {
  if (typeof v === "string") return v;
  if (v === null || v === undefined) return fallback;
  return typeof v === "object" ? JSON.stringify(v) : String(v);
}

export default function DashboardVisualPreview({
  discovery,
  designPresetId,
  onSelectPreset,
}: Props) {
  const [previewDevice, setPreviewDevice] = useState<"WEB" | "MOBILE">("WEB");
  const preset = getPresetById(designPresetId);
  const bp = discovery.blueprint;
  const sitemap = Array.isArray(bp?.sitemap) ? bp.sitemap : [];
  const widgets = Array.isArray(bp?.dashboardLayout?.widgets)
    ? bp.dashboardLayout.widgets
    : [];
  const mustFeatures = Array.isArray(discovery.analysis?.features?.must)
    ? discovery.analysis.features.must
    : [];

  const kpiData = [
    { label: "Rekod Aktif", value: "128", delta: "+14%" },
    { label: "Kadar Siap", value: "94%", delta: "+6%" },
    { label: "Jimat Masa", value: "12j/mg", delta: "Automasi" },
    { label: "Tindakan Segera", value: "3", delta: "Semak" },
  ];

  const barHeights = [42, 65, 58, 82, 74, 92, 86];

  return (
    <div className="space-y-5">
      {/* Header + Anti-AI-Slop Theme Selector */}
      <div className="rounded-2xl bg-[#0f172a] border border-slate-800 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-300 bg-amber-500/15 border border-amber-500/30 px-2.5 py-0.5 rounded-full">
              <Palette className="w-3.5 h-3.5" />
              Pratonton Visual Dashboard + Anti-AI-Slop (`DESIGN.md`)
            </div>
            <h3 className="text-base font-bold text-white mt-1">
              Rupa Sebenar Dashboard &amp; Alur Kerja Yang AI Akan Bina
            </h3>
            <p className="text-xs text-slate-400">
              Pilih palet kraf manusia (60-30-10) di bawah — pilihan ini dikunci terus ke dalam fail{" "}
              <code>DESIGN.md</code> di dalam Starter Kit ZIP supaya hasil tidak nampak klise buatan AI.
            </p>
          </div>

          <div className="flex rounded-xl bg-slate-900 border border-slate-700 p-0.5 self-start lg:self-auto shrink-0">
            <button
              type="button"
              onClick={() => setPreviewDevice("WEB")}
              className={`inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
                previewDevice === "WEB" ? "bg-indigo-600 text-white" : "text-slate-400 hover:text-white"
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              Web Desktop
            </button>
            <button
              type="button"
              onClick={() => setPreviewDevice("MOBILE")}
              className={`inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
                previewDevice === "MOBILE" ? "bg-indigo-600 text-white" : "text-slate-400 hover:text-white"
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              Telefon Tegak
            </button>
          </div>
        </div>

        {/* 4 Human-Crafted Presets */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {ANTI_SLOP_PRESETS.map((p) => {
            const active = p.id === preset.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => onSelectPreset(p.id)}
                className={`p-3 rounded-xl border text-left transition cursor-pointer space-y-1.5 ${
                  active
                    ? "bg-slate-800/90 border-white/60 ring-1 ring-white/30"
                    : "bg-slate-950/60 border-slate-800 hover:border-slate-600"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-white">{p.name}</span>
                  <div className="flex items-center gap-1 shrink-0">
                    <span className="w-3 h-3 rounded-full border border-slate-600" style={{ backgroundColor: p.canvasBg }} />
                    <span className="w-3 h-3 rounded-full" style={{ backgroundColor: p.accentHex }} />
                  </div>
                </div>
                <div className="text-[10px] text-slate-400">
                  Fon: {p.headingFont} + {p.bodyFont}
                </div>
              </button>
            );
          })}
        </div>

        {/* Live Visual Workflow Flow Strip */}
        {sitemap.length > 0 && (
          <div className="pt-2 border-t border-slate-800/80 space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Diagram Alur Kerja Skrin (Pengguna → Dashboard → Tindakan)
            </div>
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {sitemap.map((s, idx) => (
                <React.Fragment key={`${safeText(s.route)}-${idx}`}>
                  <div
                    className="px-3 py-2 rounded-xl border shrink-0 min-w-[135px]"
                    style={{
                      backgroundColor: idx === 2 ? preset.accentHex : "#0b1120",
                      borderColor: idx === 2 ? preset.accentHex : "#1e293b",
                      color: "#ffffff",
                    }}
                  >
                    <div className="text-[10px] font-mono opacity-80">{safeText(s.route)}</div>
                    <div className="text-xs font-bold truncate">{safeText(s.screenName)}</div>
                  </div>
                  {idx < sitemap.length - 1 && (
                    <ArrowRight className="w-4 h-4 text-slate-500 shrink-0" />
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>
        )}

        {/* Realistic Live Visual Dashboard Mockup */}
        <div className="pt-2 flex justify-center">
          <div
            className={`w-full transition-all duration-300 shadow-2xl overflow-hidden border-2 ${
              previewDevice === "MOBILE"
                ? "max-w-[360px] rounded-[28px] border-[6px] border-slate-700"
                : "rounded-2xl border-slate-700"
            }`}
            style={{ backgroundColor: preset.canvasBg, color: preset.textPrimary }}
          >
            {/* Browser or Phone Top Chrome */}
            {previewDevice === "WEB" ? (
              <div
                className="px-4 py-2 flex items-center justify-between border-b text-[11px]"
                style={{ backgroundColor: preset.surfaceBg, borderColor: preset.borderHex }}
              >
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                </div>
                <span
                  className="px-3 py-0.5 rounded-md font-mono text-[10px] border truncate max-w-[260px]"
                  style={{ borderColor: preset.borderHex, color: preset.textMuted }}
                >
                  https://{bp?.projectSlug || "app"}.my/dashboard
                </span>
                <span className="text-[10px] font-semibold" style={{ color: preset.accentHex }}>
                  {preset.headingFont}
                </span>
              </div>
            ) : (
              <div
                className="px-5 py-2 flex items-center justify-between border-b text-[10px] font-semibold"
                style={{ backgroundColor: preset.surfaceBg, borderColor: preset.borderHex, color: preset.textMuted }}
              >
                <span>9:41</span>
                <div className="w-16 h-3 rounded-full bg-slate-900" />
                <span>5G 100%</span>
              </div>
            )}

            {/* Dashboard Inner Body */}
            <div className={`flex ${previewDevice === "MOBILE" ? "flex-col" : "flex-row"}`}>
              {/* Desktop Sidebar */}
              {previewDevice === "WEB" && (
                <aside
                  className="w-48 p-3.5 border-r shrink-0 space-y-3"
                  style={{ backgroundColor: preset.surfaceBg, borderColor: preset.borderHex }}
                >
                  <div className="font-bold text-xs truncate">{discovery.ideaTitle}</div>
                  <nav className="space-y-1">
                    {(sitemap.length ? sitemap : [{ screenName: "Dashboard", route: "/dashboard" }]).slice(0, 5).map((item, i) => (
                      <div
                        key={i}
                        className="px-2.5 py-1.5 rounded-lg text-[11px] font-medium truncate"
                        style={{
                          backgroundColor: i === 2 || (sitemap.length <= 2 && i === 0) ? preset.accentSoftBg : "transparent",
                          color: i === 2 || (sitemap.length <= 2 && i === 0) ? preset.accentHex : preset.textMuted,
                        }}
                      >
                        {safeText(item.screenName)}
                      </div>
                    ))}
                  </nav>
                </aside>
              )}

              {/* Main Dashboard Canvas */}
              <div className="flex-1 p-4 space-y-3.5 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-bold truncate">Dashboard Utama</div>
                    <div className="text-[11px] truncate" style={{ color: preset.textMuted }}>
                      Ringkasan operasi {discovery.ideaTitle}
                    </div>
                  </div>
                  <span
                    className="px-3 py-1.5 rounded-full text-[11px] font-bold text-white shrink-0"
                    style={{ backgroundColor: preset.accentHex }}
                  >
                    + Rekod Baharu
                  </span>
                </div>

                {/* 4 KPI Cards */}
                <div className={`grid gap-2.5 ${previewDevice === "MOBILE" ? "grid-cols-2" : "grid-cols-4"}`}>
                  {kpiData.map((k) => (
                    <div
                      key={k.label}
                      className="p-3 rounded-xl border"
                      style={{ backgroundColor: preset.surfaceBg, borderColor: preset.borderHex }}
                    >
                      <div className="text-[10px]" style={{ color: preset.textMuted }}>{k.label}</div>
                      <div className="mt-1 flex items-baseline justify-between gap-1">
                        <span className="text-base font-bold">{k.value}</span>
                        <span
                          className="text-[10px] font-semibold px-1.5 py-0.5 rounded"
                          style={{ backgroundColor: preset.accentSoftBg, color: preset.accentHex }}
                        >
                          {k.delta}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Chart + Activity Table */}
                <div className={`grid gap-3 ${previewDevice === "MOBILE" ? "grid-cols-1" : "grid-cols-5"}`}>
                  <div
                    className={`${previewDevice === "MOBILE" ? "" : "col-span-2"} p-3.5 rounded-xl border space-y-2`}
                    style={{ backgroundColor: preset.surfaceBg, borderColor: preset.borderHex }}
                  >
                    <div className="text-xs font-bold">
                      {safeText(widgets[1]?.name, "Prestasi 7 Hari")}
                    </div>
                    <div className="h-24 flex items-end justify-between gap-1.5 pt-2">
                      {barHeights.map((h, i) => (
                        <div key={i} className="flex-1 flex flex-col items-center gap-1">
                          <div
                            className="w-full rounded-t-md transition-all"
                            style={{
                              height: `${h}%`,
                              backgroundColor: i === 5 ? preset.accentHex : preset.accentSoftBg,
                              border: `1px solid ${preset.accentHex}33`,
                            }}
                          />
                          <span className="text-[9px]" style={{ color: preset.textMuted }}>
                            H{i + 1}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div
                    className={`${previewDevice === "MOBILE" ? "" : "col-span-3"} p-3.5 rounded-xl border space-y-2`}
                    style={{ backgroundColor: preset.surfaceBg, borderColor: preset.borderHex }}
                  >
                    <div className="text-xs font-bold">
                      {safeText(widgets[2]?.name, "Aliran Kerja & Ciri Aktif")}
                    </div>
                    <div className="space-y-1.5">
                      {(mustFeatures.length ? mustFeatures : ["Pengurusan rekod utama", "Notifikasi status", "Eksport laporan"])
                        .slice(0, 3)
                        .map((feat, i) => (
                          <div
                            key={i}
                            className="px-2.5 py-1.5 rounded-lg border flex items-center justify-between gap-2 text-[11px]"
                            style={{ borderColor: preset.borderHex }}
                          >
                            <span className="truncate">{safeText(feat)}</span>
                            <span
                              className="text-[10px] font-semibold px-2 py-0.5 rounded-full shrink-0"
                              style={{ backgroundColor: preset.accentSoftBg, color: preset.accentHex }}
                            >
                              Aktif
                            </span>
                          </div>
                        ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Mobile Bottom Navigation */}
            {previewDevice === "MOBILE" && (
              <div
                className="px-4 py-2 border-t flex items-center justify-around text-[10px] font-semibold"
                style={{ backgroundColor: preset.surfaceBg, borderColor: preset.borderHex, color: preset.textMuted }}
              >
                <span style={{ color: preset.accentHex }}>Dashboard</span>
                <span>Rekod</span>
                <span>Analitik</span>
                <span>Tetapan</span>
              </div>
            )}
          </div>
        </div>

        {/* Anti-AI-Slop Guardrail Checklist */}
        <div className="pt-3 border-t border-slate-800/80 space-y-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-300">
            <ShieldCheck className="w-4 h-4" />
            Peraturan Anti-AI-Slop Disertakan Automatik Dalam `DESIGN.md` (Starter Kit ZIP)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {ANTI_SLOP_RULES_CHECKLIST.map((rule) => (
              <div
                key={rule}
                className="p-2 rounded-lg bg-slate-950/60 border border-slate-800 text-[11px] text-slate-300 flex items-start gap-1.5"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                <span>{rule}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
