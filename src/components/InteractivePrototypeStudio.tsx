"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  Monitor,
  MousePointerClick,
  Palette,
  Plus,
  Smartphone,
  Trash2,
} from "lucide-react";
import {
  ANTI_SLOP_PRESETS,
  ANTI_SLOP_RULES_CHECKLIST,
  getPresetById,
  type AntiSlopPresetId,
} from "@/lib/anti-slop-design";
import type { IdeaDiscovery, SitemapRoute } from "@/types/discovery";

interface Props {
  discovery: IdeaDiscovery;
  designPresetId: AntiSlopPresetId;
  onSelectPreset: (id: AntiSlopPresetId) => void;
  onUpdateSitemap: (nextSitemap: SitemapRoute[]) => Promise<void>;
}

function safeText(v: unknown, fallback = ""): string {
  if (typeof v === "string") return v;
  if (v === null || v === undefined) return fallback;
  return typeof v === "object" ? JSON.stringify(v) : String(v);
}

interface ProtoRecord {
  id: string;
  title: string;
  status: "MENUNGGU" | "DIPROSES" | "SELESAI";
  amount: string;
}

export default function InteractivePrototypeStudio({
  discovery,
  designPresetId,
  onSelectPreset,
  onUpdateSitemap,
}: Props) {
  const preset = getPresetById(designPresetId);
  const sitemap: SitemapRoute[] = Array.isArray(discovery.blueprint?.sitemap)
    ? discovery.blueprint.sitemap
    : [
        {
          screenName: "Utama",
          route: "/",
          filePath: "src/app/page.tsx",
          dataUsed: ["summary"],
          accessRoles: ["Awam"],
          layoutNotes: "Halaman utama idea pengguna",
        },
        {
          screenName: "Dashboard",
          route: "/dashboard",
          filePath: "src/app/dashboard/page.tsx",
          dataUsed: ["kpis", "records"],
          accessRoles: ["Pemilik"],
          layoutNotes: "Papan pemuka utama",
        },
      ];

  const [device, setDevice] = useState<"WEB" | "MOBILE">("WEB");
  const [currentRoute, setCurrentRoute] = useState<string>(
    sitemap[2]?.route || sitemap[0]?.route || "/dashboard"
  );
  const [clickTrail, setClickTrail] = useState<string[]>([
    sitemap[2]?.route || sitemap[0]?.route || "/dashboard",
  ]);

  // Interactive prototype live state
  const [records, setRecords] = useState<ProtoRecord[]>([
    { id: "REC-01", title: `Pesanan / Rekod Pertama (${discovery.ideaTitle})`, status: "DIPROSES", amount: `${discovery.market.currency} 120` },
    { id: "REC-02", title: "Permintaan Pelanggan Baharu", status: "MENUNGGU", amount: `${discovery.market.currency} 85` },
    { id: "REC-03", title: "Rekod Operasi Disahkan", status: "SELESAI", amount: `${discovery.market.currency} 240` },
  ]);
  const [selectedRecordId, setSelectedRecordId] = useState<string>("REC-01");
  const [showAddForm, setShowAddForm] = useState(false);
  const [newRecTitle, setNewRecTitle] = useState("");
  const [newPageName, setNewPageName] = useState("");
  const [newPageRoute, setNewPageRoute] = useState("");

  function navigateTo(route: string, actionLabel?: string) {
    setCurrentRoute(route);
    setClickTrail((prev) => [...prev.slice(-7), actionLabel ? `${actionLabel} → ${route}` : route]);
  }

  function handleAddProtoRecord(e: React.FormEvent) {
    e.preventDefault();
    if (!newRecTitle.trim()) return;
    const next: ProtoRecord = {
      id: `REC-0${records.length + 1}`,
      title: newRecTitle.trim(),
      status: "MENUNGGU",
      amount: `${discovery.market.currency} 95`,
    };
    setRecords((prev) => [next, ...prev]);
    setNewRecTitle("");
    setShowAddForm(false);
    setClickTrail((prev) => [...prev.slice(-7), `+ Tambah "${next.title.slice(0, 18)}"`]);
  }

  function cycleStatus(id: string) {
    setRecords((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        const nextStatus =
          r.status === "MENUNGGU" ? "DIPROSES" : r.status === "DIPROSES" ? "SELESAI" : "MENUNGGU";
        return { ...r, status: nextStatus };
      })
    );
  }

  async function handleAddUserPage(e: React.FormEvent) {
    e.preventDefault();
    if (!newPageName.trim()) return;
    const cleanRoute =
      newPageRoute.trim().startsWith("/")
        ? newPageRoute.trim()
        : `/${newPageName
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")}`;
    const created: SitemapRoute = {
      screenName: newPageName.trim(),
      route: cleanRoute,
      filePath: `src/app${cleanRoute}/page.tsx`,
      dataUsed: ["user_custom_data"],
      accessRoles: ["Pemilik", "Pengguna"],
      layoutNotes: `Halaman ditambah sendiri oleh pemilik idea: ${newPageName.trim()}`,
    };
    await onUpdateSitemap([...sitemap, created]);
    setNewPageName("");
    setNewPageRoute("");
    navigateTo(cleanRoute, "+ Halaman Sendiri");
  }

  async function handleRemovePage(route: string) {
    if (sitemap.length <= 2) return;
    const next = sitemap.filter((s) => s.route !== route);
    await onUpdateSitemap(next);
    if (currentRoute === route) setCurrentRoute(next[0].route);
  }

  const activeScreen = sitemap.find((s) => s.route === currentRoute) || sitemap[0];
  const selectedRec = records.find((r) => r.id === selectedRecordId) || records[0];
  const isLogin = /login|auth|masuk/i.test(activeScreen.route + activeScreen.screenName);
  const isLanding = activeScreen.route === "/";
  const isDetail = /\[id\]|butiran|detail/i.test(activeScreen.route + activeScreen.screenName);
  const isSettings = /setting|tetapan/i.test(activeScreen.route + activeScreen.screenName);

  return (
    <div className="rounded-2xl bg-[#0f172a] border border-slate-800 p-4 sm:p-5 space-y-4">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 rounded-full">
            <MousePointerClick className="w-3.5 h-3.5" />
            Prototaip Interaktif Boleh Klik (Bina Dari Idea Anda)
          </div>
          <h3 className="text-base font-bold text-white mt-1">
            Uji Pengalaman Pengguna, Layout, Navigasi &amp; Interaksi Sebelum Pembangunan
          </h3>
          <p className="text-xs text-slate-400">
            Klik menu navigasi, butang CTA, tambah rekod, atau ubah status di dalam bingkai di bawah untuk
            menguji aliran sebenar website/app anda.
          </p>
        </div>

        <div className="flex rounded-xl bg-slate-900 border border-slate-700 p-0.5 self-start lg:self-auto shrink-0">
          <button
            type="button"
            onClick={() => setDevice("WEB")}
            className={`inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
              device === "WEB" ? "bg-indigo-600 text-white" : "text-slate-400 hover:text-white"
            }`}
          >
            <Monitor className="w-3.5 h-3.5" />
            Web Desktop
          </button>
          <button
            type="button"
            onClick={() => setDevice("MOBILE")}
            className={`inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
              device === "MOBILE" ? "bg-indigo-600 text-white" : "text-slate-400 hover:text-white"
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            Telefon Tegak
          </button>
        </div>
      </div>

      {/* Anti-AI-Slop Theme Picker */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
        {ANTI_SLOP_PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => onSelectPreset(p.id)}
            className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
              p.id === preset.id
                ? "bg-slate-800 border-white/60"
                : "bg-slate-950/60 border-slate-800 hover:border-slate-600"
            }`}
          >
            <div className="flex items-center justify-between gap-1">
              <span className="text-[11px] font-bold text-white truncate">{p.name}</span>
              <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: p.accentHex }} />
            </div>
            <div className="text-[10px] text-slate-400 truncate">{p.headingFont} + {p.bodyFont}</div>
          </button>
        ))}
      </div>

      {/* Add / Switch Pages Bar (User's Own Idea Pages) */}
      <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] font-bold uppercase text-slate-400 mr-1">Halaman Prototaip:</span>
          {sitemap.map((s) => (
            <div
              key={s.route}
              className={`inline-flex items-center gap-1 rounded-lg border text-xs px-2.5 py-1 ${
                currentRoute === s.route
                  ? "bg-indigo-600 border-indigo-400 text-white font-semibold"
                  : "bg-slate-900 border-slate-700 text-slate-300"
              }`}
            >
              <button type="button" onClick={() => navigateTo(s.route)} className="cursor-pointer">
                {safeText(s.screenName)} <span className="opacity-60 font-mono text-[10px]">{s.route}</span>
              </button>
              {sitemap.length > 2 && (
                <button
                  type="button"
                  onClick={() => handleRemovePage(s.route)}
                  title="Buang halaman"
                  className="opacity-60 hover:opacity-100 hover:text-rose-300 cursor-pointer ml-1"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              )}
            </div>
          ))}
        </div>

        <form onSubmit={handleAddUserPage} className="flex flex-wrap gap-2">
          <input
            value={newPageName}
            onChange={(e) => setNewPageName(e.target.value)}
            placeholder="+ Tambah halaman idea anda sendiri (cth: Tempahan, Menu, Invois)"
            className="flex-1 min-w-[200px] px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
          />
          <input
            value={newPageRoute}
            onChange={(e) => setNewPageRoute(e.target.value)}
            placeholder="/laluan (pilihan)"
            className="w-36 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono text-white"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Tambah Halaman
          </button>
        </form>
      </div>

      {/* LIVE CLICKABLE PROTOTYPE FRAME */}
      <div className="flex justify-center">
        <div
          className={`w-full transition-all duration-300 shadow-2xl overflow-hidden border-2 ${
            device === "MOBILE"
              ? "max-w-[375px] rounded-[28px] border-[6px] border-slate-700"
              : "rounded-2xl border-slate-700"
          }`}
          style={{ backgroundColor: preset.canvasBg, color: preset.textPrimary }}
        >
          {/* Top Chrome */}
          <div
            className="px-4 py-2 flex items-center justify-between border-b text-[11px]"
            style={{ backgroundColor: preset.surfaceBg, borderColor: preset.borderHex }}
          >
            <span className="font-bold truncate">{discovery.ideaTitle}</span>
            <span className="font-mono text-[10px] px-2 py-0.5 rounded border" style={{ borderColor: preset.borderHex, color: preset.accentHex }}>
              {activeScreen.route}
            </span>
          </div>

          <div className={`flex ${device === "MOBILE" ? "flex-col" : "flex-row"} min-h-[360px]`}>
            {/* Interactive Sidebar on Web (non-landing/non-login) */}
            {device === "WEB" && !isLanding && !isLogin && (
              <aside
                className="w-48 p-3 border-r shrink-0 space-y-1"
                style={{ backgroundColor: preset.surfaceBg, borderColor: preset.borderHex }}
              >
                {sitemap.map((s) => (
                  <button
                    key={s.route}
                    type="button"
                    onClick={() => navigateTo(s.route)}
                    className="w-full text-left px-2.5 py-2 rounded-lg text-xs font-medium transition cursor-pointer truncate"
                    style={{
                      backgroundColor: currentRoute === s.route ? preset.accentSoftBg : "transparent",
                      color: currentRoute === s.route ? preset.accentHex : preset.textMuted,
                    }}
                  >
                    {safeText(s.screenName)}
                  </button>
                ))}
              </aside>
            )}

            {/* Interactive Page Content */}
            <div className="flex-1 p-4 sm:p-5 space-y-4 min-w-0">
              {isLanding ? (
                <div className="py-6 text-center space-y-3 max-w-md mx-auto">
                  <span
                    className="inline-block text-[10px] font-bold px-2.5 py-1 rounded-full"
                    style={{ backgroundColor: preset.accentSoftBg, color: preset.accentHex }}
                  >
                    Prototaip Halaman Utama
                  </span>
                  <h4 className="text-xl font-bold leading-tight">{discovery.ideaTitle}</h4>
                  <p className="text-xs" style={{ color: preset.textMuted }}>
                    {discovery.userIdeaNotes || discovery.analysis?.executiveSummary || "Menyelesaikan masalah utama pengguna dengan aliran kerja pantas."}
                  </p>
                  <div className="flex flex-wrap justify-center gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => navigateTo(sitemap.find((s) => /dashboard/i.test(s.route))?.route || "/dashboard", "Klik CTA Utama")}
                      className="px-4 py-2 rounded-full text-xs font-bold text-white cursor-pointer"
                      style={{ backgroundColor: preset.accentHex }}
                    >
                      Buka Dashboard →
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateTo(sitemap.find((s) => /login/i.test(s.route))?.route || "/login", "Klik Log Masuk")}
                      className="px-4 py-2 rounded-full text-xs font-semibold border cursor-pointer"
                      style={{ borderColor: preset.borderHex, color: preset.textPrimary }}
                    >
                      Log Masuk
                    </button>
                  </div>
                </div>
              ) : isLogin ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    navigateTo(sitemap.find((s) => /dashboard/i.test(s.route))?.route || "/dashboard", "Hantar Log Masuk");
                  }}
                  className="max-w-xs mx-auto py-4 space-y-3"
                >
                  <h4 className="text-base font-bold">Log Masuk ke {discovery.ideaTitle}</h4>
                  <input
                    defaultValue="pengguna@contoh.my"
                    className="w-full px-3 py-2 rounded-lg border text-xs"
                    style={{ backgroundColor: preset.surfaceBg, borderColor: preset.borderHex }}
                  />
                  <input
                    type="password"
                    defaultValue="••••••••"
                    className="w-full px-3 py-2 rounded-lg border text-xs"
                    style={{ backgroundColor: preset.surfaceBg, borderColor: preset.borderHex }}
                  />
                  <button
                    type="submit"
                    className="w-full py-2 rounded-full text-xs font-bold text-white cursor-pointer"
                    style={{ backgroundColor: preset.accentHex }}
                  >
                    Log Masuk &amp; Pergi Ke Dashboard →
                  </button>
                </form>
              ) : isDetail ? (
                <div className="space-y-3">
                  <button
                    type="button"
                    onClick={() => navigateTo(sitemap.find((s) => /dashboard/i.test(s.route))?.route || "/dashboard", "Kembali")}
                    className="text-xs font-semibold cursor-pointer"
                    style={{ color: preset.accentHex }}
                  >
                    ← Kembali ke Dashboard
                  </button>
                  <div className="p-4 rounded-xl border space-y-2" style={{ backgroundColor: preset.surfaceBg, borderColor: preset.borderHex }}>
                    <div className="text-[10px] font-mono" style={{ color: preset.textMuted }}>{selectedRec.id}</div>
                    <h4 className="text-sm font-bold">{selectedRec.title}</h4>
                    <div className="text-xs">Amaun: <strong>{selectedRec.amount}</strong></div>
                    <div className="pt-2 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => cycleStatus(selectedRec.id)}
                        className="px-3 py-1.5 rounded-full text-xs font-bold text-white cursor-pointer"
                        style={{ backgroundColor: preset.accentHex }}
                      >
                        Status: {selectedRec.status} (Klik Ubah)
                      </button>
                    </div>
                  </div>
                </div>
              ) : isSettings ? (
                <div className="space-y-3">
                  <h4 className="text-sm font-bold">Tetapan Projek &amp; Akaun</h4>
                  <div className="p-3.5 rounded-xl border space-y-2 text-xs" style={{ backgroundColor: preset.surfaceBg, borderColor: preset.borderHex }}>
                    <div><strong>Pasaran:</strong> {discovery.market.region} ({discovery.market.currency})</div>
                    <div><strong>Tema DESIGN.md:</strong> {preset.name} ({preset.headingFont})</div>
                    <div className="flex items-center gap-2 pt-1">
                      <input type="checkbox" defaultChecked />
                      <span>Aktifkan notifikasi automatik kepada pengguna</span>
                    </div>
                  </div>
                </div>
              ) : (
                /* Interactive Dashboard / Records / Custom Page */
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h4 className="text-sm font-bold">{safeText(activeScreen.screenName)}</h4>
                      <div className="text-[11px]" style={{ color: preset.textMuted }}>
                        {safeText(activeScreen.layoutNotes)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowAddForm((v) => !v)}
                      className="px-3 py-1.5 rounded-full text-xs font-bold text-white cursor-pointer shrink-0"
                      style={{ backgroundColor: preset.accentHex }}
                    >
                      + Rekod Baharu
                    </button>
                  </div>

                  {showAddForm && (
                    <form
                      onSubmit={handleAddProtoRecord}
                      className="p-3 rounded-xl border flex gap-2"
                      style={{ backgroundColor: preset.surfaceBg, borderColor: preset.accentHex }}
                    >
                      <input
                        value={newRecTitle}
                        onChange={(e) => setNewRecTitle(e.target.value)}
                        placeholder="Taip nama rekod ujian..."
                        className="flex-1 px-2.5 py-1.5 rounded-lg border text-xs"
                        style={{ borderColor: preset.borderHex }}
                      />
                      <button
                        type="submit"
                        className="px-3 py-1.5 rounded-lg text-xs font-bold text-white cursor-pointer"
                        style={{ backgroundColor: preset.accentHex }}
                      >
                        Simpan
                      </button>
                    </form>
                  )}

                  {/* KPI Row */}
                  <div className={`grid gap-2 ${device === "MOBILE" ? "grid-cols-2" : "grid-cols-3"}`}>
                    <div className="p-2.5 rounded-xl border" style={{ backgroundColor: preset.surfaceBg, borderColor: preset.borderHex }}>
                      <div className="text-[10px]" style={{ color: preset.textMuted }}>Jumlah Rekod</div>
                      <div className="text-base font-bold">{records.length}</div>
                    </div>
                    <div className="p-2.5 rounded-xl border" style={{ backgroundColor: preset.surfaceBg, borderColor: preset.borderHex }}>
                      <div className="text-[10px]" style={{ color: preset.textMuted }}>Selesai</div>
                      <div className="text-base font-bold" style={{ color: preset.accentHex }}>
                        {records.filter((r) => r.status === "SELESAI").length}
                      </div>
                    </div>
                    {device === "WEB" && (
                      <div className="p-2.5 rounded-xl border" style={{ backgroundColor: preset.surfaceBg, borderColor: preset.borderHex }}>
                        <div className="text-[10px]" style={{ color: preset.textMuted }}>Halaman Aktif</div>
                        <div className="text-base font-bold">{sitemap.length}</div>
                      </div>
                    )}
                  </div>

                  {/* Interactive Records Table */}
                  <div className="space-y-1.5">
                    {records.map((rec) => (
                      <div
                        key={rec.id}
                        className="p-2.5 rounded-xl border flex items-center justify-between gap-2 text-xs"
                        style={{ backgroundColor: preset.surfaceBg, borderColor: preset.borderHex }}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedRecordId(rec.id);
                            const detailRoute =
                              sitemap.find((s) => /\[id\]|butiran|detail/i.test(s.route + s.screenName))?.route ||
                              "/dashboard/items/[id]";
                            navigateTo(detailRoute, `Buka ${rec.id}`);
                          }}
                          className="text-left font-semibold hover:underline cursor-pointer truncate"
                        >
                          {rec.title}
                        </button>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-[11px] font-mono">{rec.amount}</span>
                          <button
                            type="button"
                            onClick={() => cycleStatus(rec.id)}
                            className="text-[10px] font-bold px-2 py-0.5 rounded-full cursor-pointer"
                            style={{ backgroundColor: preset.accentSoftBg, color: preset.accentHex }}
                          >
                            {rec.status}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Mobile Bottom Nav */}
          {device === "MOBILE" && (
            <div
              className="px-3 py-2 border-t flex items-center justify-around gap-1 overflow-x-auto"
              style={{ backgroundColor: preset.surfaceBg, borderColor: preset.borderHex }}
            >
              {sitemap.slice(0, 5).map((s) => (
                <button
                  key={s.route}
                  type="button"
                  onClick={() => navigateTo(s.route)}
                  className="text-[10px] font-semibold px-2 py-1 rounded cursor-pointer truncate"
                  style={{
                    color: currentRoute === s.route ? preset.accentHex : preset.textMuted,
                  }}
                >
                  {safeText(s.screenName)}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Live Click Trail + Anti-AI-Slop Rules */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800 text-[11px]">
        <div className="text-slate-400">
          <strong className="text-indigo-300">Jejak Interaksi Diuji:</strong>{" "}
          <span className="font-mono">{clickTrail.join("  →  ")}</span>
        </div>
        <div className="inline-flex items-center gap-1 text-emerald-300">
          <Palette className="w-3.5 h-3.5" />
          <span>{ANTI_SLOP_RULES_CHECKLIST.length} Peraturan Anti-AI-Slop dikunci ke `DESIGN.md`</span>
        </div>
      </div>
    </div>
  );
}
