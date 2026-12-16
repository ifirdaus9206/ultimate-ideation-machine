"use client";

import React, { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Edit3,
  LayoutGrid,
  Monitor,
  Plus,
  RefreshCw,
  Smartphone,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import type {
  BrandThemeColor,
  ProjectStoryboard,
  ScreenBlockType,
  ScreenTemplateType,
  StoryboardScreen,
} from "@/types/uim";

interface Props {
  storyboard?: ProjectStoryboard;
  projectTitle: string;
  onGenerate: (deviceMode: "MOBILE" | "WEB") => Promise<void>;
  onSave: (next: ProjectStoryboard) => Promise<void>;
  generating: boolean;
}

const THEME_STYLES: Record<
  BrandThemeColor,
  { accent: string; soft: string; text: string; dot: string }
> = {
  orange: {
    accent: "bg-orange-500 text-white",
    soft: "bg-orange-100 text-orange-700",
    text: "text-orange-600",
    dot: "bg-orange-500",
  },
  indigo: {
    accent: "bg-indigo-600 text-white",
    soft: "bg-indigo-100 text-indigo-700",
    text: "text-indigo-600",
    dot: "bg-indigo-500",
  },
  emerald: {
    accent: "bg-emerald-600 text-white",
    soft: "bg-emerald-100 text-emerald-700",
    text: "text-emerald-600",
    dot: "bg-emerald-500",
  },
  sky: {
    accent: "bg-sky-600 text-white",
    soft: "bg-sky-100 text-sky-700",
    text: "text-sky-600",
    dot: "bg-sky-500",
  },
  rose: {
    accent: "bg-rose-600 text-white",
    soft: "bg-rose-100 text-rose-700",
    text: "text-rose-600",
    dot: "bg-rose-500",
  },
};

const BLOCK_OPTIONS: { type: ScreenBlockType; label: string }[] = [
  { type: "HERO_SPLASH", label: "Hero / Splash" },
  { type: "SEARCH_BAR", label: "Bar Carian" },
  { type: "PROMO_BANNER", label: "Banner Promo" },
  { type: "CATEGORY_CHIPS", label: "Tag Kategori" },
  { type: "CARD_GRID", label: "Grid Kad Item" },
  { type: "DETAIL_VIEW", label: "Paparan Butiran" },
  { type: "ORDER_CART", label: "Troli / Ringkasan" },
  { type: "MAP_TRACKER", label: "Peta / Penjejak" },
  { type: "STATS_METRICS", label: "Metrik & Graf" },
  { type: "AUTH_FORM", label: "Borang Log Masuk" },
  { type: "PROFILE_MENU", label: "Menu Profil" },
  { type: "CTA_BUTTON", label: "Butang CTA" },
];

const TEMPLATE_OPTIONS: { template: ScreenTemplateType; label: string }[] = [
  { template: "SPLASH", label: "Splash / Welcome" },
  { template: "AUTH", label: "Login / Daftar" },
  { template: "HOME", label: "Home / Dashboard" },
  { template: "CATALOG", label: "Katalog / Carian" },
  { template: "DETAIL", label: "Butiran Item" },
  { template: "CHECKOUT", label: "Troli / Checkout" },
  { template: "TRACKING", label: "Peta / Analitik" },
  { template: "PROFILE", label: "Profil / Tetapan" },
  { template: "CUSTOM", label: "Skrin Tersuai" },
];

function uid(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
}

function renderMiniBlock(
  block: StoryboardScreen["blocks"][number],
  theme: (typeof THEME_STYLES)[BrandThemeColor]
) {
  switch (block.type) {
    case "HERO_SPLASH":
      return (
        <div className={`rounded-xl p-3.5 text-center space-y-1.5 ${theme.accent}`}>
          <div className="w-8 h-8 rounded-xl bg-white/25 mx-auto flex items-center justify-center font-bold text-sm">
            ★
          </div>
          <div className="text-xs font-bold leading-tight">{block.label}</div>
          {block.detail && <div className="text-[10px] opacity-90">{block.detail}</div>}
        </div>
      );
    case "SEARCH_BAR":
      return (
        <div className="rounded-lg bg-slate-100 border border-slate-200 px-2.5 py-1.5 text-[10px] text-slate-500 flex items-center justify-between">
          <span className="truncate">🔍 {block.label}</span>
          <span className="text-[9px] text-slate-400">Tapis</span>
        </div>
      );
    case "PROMO_BANNER":
      return (
        <div className={`rounded-xl p-2.5 ${theme.accent} space-y-1`}>
          <div className="text-[11px] font-bold leading-tight">{block.label}</div>
          {block.detail && <div className="text-[9px] opacity-90">{block.detail}</div>}
          <span className="inline-block text-[9px] bg-slate-900 text-white px-2 py-0.5 rounded-full mt-0.5">
            Lihat Sekarang
          </span>
        </div>
      );
    case "CATEGORY_CHIPS":
      return (
        <div className="flex flex-wrap gap-1">
          {(block.detail || "Popular · Baharu · Pilihan")
            .split(/[·,]/)
            .slice(0, 4)
            .map((chip, i) => (
              <span
                key={i}
                className={`text-[9px] font-semibold px-2 py-0.5 rounded-full ${
                  i === 0 ? theme.accent : theme.soft
                }`}
              >
                {chip.trim()}
              </span>
            ))}
        </div>
      );
    case "CARD_GRID":
      return (
        <div className="space-y-1">
          <div className="text-[10px] font-bold text-slate-800">{block.label}</div>
          <div className="grid grid-cols-2 gap-1.5">
            {[1, 2].map((n) => (
              <div key={n} className="rounded-lg bg-slate-100 border border-slate-200 p-1.5 space-y-1">
                <div className={`h-8 rounded-md ${theme.soft} flex items-center justify-center text-[10px] font-bold`}>
                  #{n}
                </div>
                <div className="h-1.5 w-4/5 bg-slate-300 rounded" />
                <div className="h-1.5 w-1/2 bg-slate-200 rounded" />
              </div>
            ))}
          </div>
        </div>
      );
    case "AUTH_FORM":
      return (
        <div className="space-y-1.5">
          <div className="text-[11px] font-bold text-slate-800">{block.label}</div>
          <div className="h-6 rounded-md bg-slate-100 border border-slate-200 px-2 flex items-center text-[9px] text-slate-400">
            nama@email.com
          </div>
          <div className="h-6 rounded-md bg-slate-100 border border-slate-200 px-2 flex items-center text-[9px] text-slate-400">
            ••••••••••
          </div>
        </div>
      );
    case "DETAIL_VIEW":
      return (
        <div className="space-y-1.5">
          <div className={`h-14 rounded-xl ${theme.soft} flex items-center justify-center text-xs font-bold`}>
            Pratonton Visual
          </div>
          <div className="text-[11px] font-bold text-slate-800">{block.label}</div>
          <div className="text-[9px] text-slate-500">{block.detail || "Penerangan lengkap item & pilihan"}</div>
        </div>
      );
    case "ORDER_CART":
      return (
        <div className="rounded-lg bg-slate-50 border border-slate-200 p-2 space-y-1.5">
          <div className="text-[10px] font-bold text-slate-800">{block.label}</div>
          <div className="flex justify-between text-[9px] text-slate-600">
            <span>Item Utama × 1</span>
            <span className="font-semibold">RM 24.90</span>
          </div>
          <div className="flex justify-between text-[9px] text-slate-600 border-t border-slate-200 pt-1">
            <span className="font-bold">Jumlah</span>
            <span className={`font-bold ${theme.text}`}>RM 24.90</span>
          </div>
        </div>
      );
    case "MAP_TRACKER":
      return (
        <div className="rounded-xl bg-slate-100 border border-slate-200 p-2.5 text-center space-y-1">
          <div className="h-10 rounded-lg bg-gradient-to-br from-slate-200 to-slate-300 flex items-center justify-center text-[10px] text-slate-600 font-semibold">
            📍 Peta / Laluan Langsung
          </div>
          <div className={`text-[10px] font-bold ${theme.text}`}>{block.label}</div>
        </div>
      );
    case "STATS_METRICS":
      return (
        <div className="grid grid-cols-2 gap-1.5">
          <div className="rounded-lg bg-slate-100 p-2 text-center">
            <div className={`text-xs font-bold ${theme.text}`}>+34%</div>
            <div className="text-[9px] text-slate-500 truncate">{block.label}</div>
          </div>
          <div className="rounded-lg bg-slate-100 p-2 text-center">
            <div className="text-xs font-bold text-slate-800">98%</div>
            <div className="text-[9px] text-slate-500">Kadar Siap</div>
          </div>
        </div>
      );
    case "PROFILE_MENU":
      return (
        <div className="space-y-1">
          <div className="flex items-center gap-2 pb-1">
            <div className={`w-7 h-7 rounded-full ${theme.accent} flex items-center justify-center text-[10px] font-bold`}>
              U
            </div>
            <div>
              <div className="text-[10px] font-bold text-slate-800">{block.label}</div>
              <div className="text-[9px] text-slate-400">akaun@pengguna.my</div>
            </div>
          </div>
          {["Profil Saya", "Pesanan & Sejarah", "Pembayaran", "Tetapan"].map((m) => (
            <div key={m} className="text-[9px] text-slate-600 py-1 border-t border-slate-100 flex justify-between">
              <span>{m}</span>
              <span>›</span>
            </div>
          ))}
        </div>
      );
    case "CTA_BUTTON":
    default:
      return (
        <div className={`rounded-full py-1.5 px-3 text-center text-[10px] font-bold ${theme.accent}`}>
          {block.label}
        </div>
      );
  }
}

export default function StoryboardBuilder({
  storyboard,
  projectTitle,
  onGenerate,
  onSave,
  generating,
}: Props) {
  const [editingScreenId, setEditingScreenId] = useState<string | null>(null);
  const [newTemplate, setNewTemplate] = useState<ScreenTemplateType>("HOME");
  const [newBlockType, setNewBlockType] = useState<ScreenBlockType>("CARD_GRID");
  const [newBlockLabel, setNewBlockLabel] = useState("");

  if (!storyboard) {
    return (
      <div className="rounded-2xl bg-gradient-to-br from-orange-950/30 via-slate-900 to-slate-950 border border-slate-800 p-8 text-center space-y-4">
        <div className="h-14 w-14 rounded-2xl bg-orange-500/15 border border-orange-500/30 text-orange-400 flex items-center justify-center mx-auto">
          <LayoutGrid className="w-7 h-7" />
        </div>
        <div className="max-w-lg mx-auto space-y-1.5">
          <h3 className="text-lg font-bold text-white">
            Studio Visual Skrin Website &amp; App (Storyboard Mockup)
          </h3>
          <p className="text-sm text-slate-400">
            Jana kerangka visual skrin aplikasi (Splash, Login, Home, Katalog, Butiran, Troli, Peta &amp; Profil)
            daripada idea <strong>{projectTitle}</strong>. Anda boleh tambah skrin baharu, padam, susun urutan,
            dan ubah suai komponen mengikut cara anda sendiri!
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            disabled={generating}
            onClick={() => onGenerate("MOBILE")}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-400 disabled:opacity-50 text-sm font-semibold text-white cursor-pointer"
          >
            {generating ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Smartphone className="w-4 h-4" />}
            {generating ? "Menjana Skrin Visual..." : "Jana Storyboard App Telefon"}
          </button>
          <button
            type="button"
            disabled={generating}
            onClick={() => onGenerate("WEB")}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-sm font-semibold text-white cursor-pointer"
          >
            <Monitor className="w-4 h-4" />
            Jana Storyboard Website
          </button>
        </div>
      </div>
    );
  }

  const theme = THEME_STYLES[storyboard.brandColor] || THEME_STYLES.orange;
  const editingScreen = storyboard.screens.find((s) => s.id === editingScreenId) ?? null;

  function updateBoard(patch: Partial<ProjectStoryboard>) {
    if (!storyboard) return;
    onSave({ ...storyboard, ...patch, updatedAt: new Date().toISOString() });
  }

  function handleAddScreen() {
    if (!storyboard) return;
    const labelObj = TEMPLATE_OPTIONS.find((t) => t.template === newTemplate);
    const created: StoryboardScreen = {
      id: uid("scr"),
      title: labelObj?.label || "Skrin Baharu",
      subtitle: "Klik ikon sunting untuk ubah suai kandungan skrin ini",
      template: newTemplate,
      blocks: [
        {
          id: uid("blk"),
          type:
            newTemplate === "SPLASH"
              ? "HERO_SPLASH"
              : newTemplate === "AUTH"
              ? "AUTH_FORM"
              : newTemplate === "CHECKOUT"
              ? "ORDER_CART"
              : newTemplate === "TRACKING"
              ? "MAP_TRACKER"
              : newTemplate === "PROFILE"
              ? "PROFILE_MENU"
              : "CARD_GRID",
          label: labelObj?.label || "Komponen Utama",
          detail: "Boleh ditambah atau dipadam mengikut cara anda",
        },
        { id: uid("blk"), type: "CTA_BUTTON", label: "Teruskan" },
      ],
    };
    updateBoard({ screens: [...storyboard.screens, created] });
  }

  function handleDeleteScreen(id: string) {
    if (!storyboard) return;
    if (editingScreenId === id) setEditingScreenId(null);
    updateBoard({ screens: storyboard.screens.filter((s) => s.id !== id) });
  }

  function handleMoveScreen(idx: number, dir: -1 | 1) {
    if (!storyboard) return;
    const target = idx + dir;
    if (target < 0 || target >= storyboard.screens.length) return;
    const next = [...storyboard.screens];
    const [item] = next.splice(idx, 1);
    next.splice(target, 0, item);
    updateBoard({ screens: next });
  }

  function updateScreen(id: string, patch: Partial<StoryboardScreen>) {
    if (!storyboard) return;
    updateBoard({
      screens: storyboard.screens.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    });
  }

  function handleAddBlock(screen: StoryboardScreen) {
    const label =
      newBlockLabel.trim() ||
      BLOCK_OPTIONS.find((b) => b.type === newBlockType)?.label ||
      "Komponen Baharu";
    updateScreen(screen.id, {
      blocks: [...screen.blocks, { id: uid("blk"), type: newBlockType, label }],
    });
    setNewBlockLabel("");
  }

  function handleDeleteBlock(screen: StoryboardScreen, blockId: string) {
    updateScreen(screen.id, {
      blocks: screen.blocks.filter((b) => b.id !== blockId),
    });
  }

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="rounded-2xl bg-[#0f172a] border border-slate-800 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <div className="text-sm font-bold text-white">
              {storyboard.brandName} — {storyboard.screens.length} Skrin Visual
            </div>
            <div className="text-xs text-slate-400">
              Tambah, padam, susun urutan (←/→), atau sunting komponen setiap skrin cara anda.
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Brand Color Dots */}
          <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-800">
            {(Object.keys(THEME_STYLES) as BrandThemeColor[]).map((color) => (
              <button
                key={color}
                type="button"
                onClick={() => updateBoard({ brandColor: color })}
                title={`Tema ${color}`}
                className={`w-4 h-4 rounded-full cursor-pointer transition ${THEME_STYLES[color].dot} ${
                  storyboard.brandColor === color ? "ring-2 ring-white scale-110" : "opacity-60 hover:opacity-100"
                }`}
              />
            ))}
          </div>

          {/* Device Mode Switch */}
          <div className="flex rounded-xl bg-slate-900 border border-slate-800 p-0.5">
            <button
              type="button"
              onClick={() => updateBoard({ deviceMode: "MOBILE" })}
              className={`inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg cursor-pointer ${
                storyboard.deviceMode === "MOBILE" ? "bg-indigo-600 text-white" : "text-slate-400"
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              App
            </button>
            <button
              type="button"
              onClick={() => updateBoard({ deviceMode: "WEB" })}
              className={`inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg cursor-pointer ${
                storyboard.deviceMode === "WEB" ? "bg-indigo-600 text-white" : "text-slate-400"
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              Web
            </button>
          </div>

          {/* Add Screen Control */}
          <div className="flex items-center gap-1.5">
            <select
              value={newTemplate}
              onChange={(e) => setNewTemplate(e.target.value as ScreenTemplateType)}
              className="px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
            >
              {TEMPLATE_OPTIONS.map((t) => (
                <option key={t.template} value={t.template}>
                  {t.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleAddScreen}
              className="inline-flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah Skrin
            </button>
          </div>

          <button
            type="button"
            disabled={generating}
            onClick={() => onGenerate(storyboard.deviceMode)}
            className="inline-flex items-center gap-1 text-xs px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 cursor-pointer"
          >
            {generating ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            Jana Semula AI
          </button>
        </div>
      </div>

      {/* Inline Editor Drawer for Selected Screen */}
      {editingScreen && (
        <div className="rounded-2xl bg-indigo-950/40 border border-indigo-500/40 p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="text-sm font-bold text-white">
              Sunting Skrin: {editingScreen.title}
            </div>
            <button
              type="button"
              onClick={() => setEditingScreenId(null)}
              className="p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] text-slate-300 mb-1">Tajuk Skrin</label>
              <input
                value={editingScreen.title}
                onChange={(e) => updateScreen(editingScreen.id, { title: e.target.value })}
                className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-300 mb-1">Subtajuk / Fungsi Skrin</label>
              <input
                value={editingScreen.subtitle}
                onChange={(e) => updateScreen(editingScreen.id, { subtitle: e.target.value })}
                className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-[11px] font-semibold uppercase text-slate-400">
              Blok Komponen Dalam Skrin ({editingScreen.blocks.length})
            </div>
            <div className="flex flex-wrap gap-2">
              {editingScreen.blocks.map((blk) => (
                <div
                  key={blk.id}
                  className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-200"
                >
                  <span className="text-[10px] text-indigo-300 font-mono">{blk.type}</span>
                  <span>{blk.label}</span>
                  <button
                    type="button"
                    onClick={() => handleDeleteBlock(editingScreen, blk.id)}
                    className="text-slate-500 hover:text-rose-400 cursor-pointer"
                    title="Padam blok"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <select
                value={newBlockType}
                onChange={(e) => setNewBlockType(e.target.value as ScreenBlockType)}
                className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
              >
                {BLOCK_OPTIONS.map((b) => (
                  <option key={b.type} value={b.type}>
                    {b.label}
                  </option>
                ))}
              </select>
              <input
                value={newBlockLabel}
                onChange={(e) => setNewBlockLabel(e.target.value)}
                placeholder="Label blok baharu (cth: Senarai Menu Popular)"
                className="flex-1 min-w-[180px] px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
              />
              <button
                type="button"
                onClick={() => handleAddBlock(editingScreen)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-medium text-white cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Tambah Blok
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Visual Mockup Grid (Phone or Web Frames) */}
      <div
        className={`grid gap-5 ${
          storyboard.deviceMode === "MOBILE"
            ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
            : "grid-cols-1 lg:grid-cols-2"
        }`}
      >
        {storyboard.screens.map((screen, idx) => (
          <div
            key={screen.id}
            className="flex flex-col gap-2 bg-slate-900/60 border border-slate-800 rounded-2xl p-3 hover:border-indigo-500/40 transition"
          >
            {/* Screen Controls Header */}
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-xs font-bold text-white truncate">
                  {idx + 1}. {screen.title}
                </div>
                <div className="text-[10px] text-slate-400 truncate">{screen.subtitle}</div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => handleMoveScreen(idx, -1)}
                  disabled={idx === 0}
                  title="Gerak ke kiri"
                  className="p-1 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-30 text-slate-300 cursor-pointer"
                >
                  <ArrowLeft className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => handleMoveScreen(idx, 1)}
                  disabled={idx === storyboard.screens.length - 1}
                  title="Gerak ke kanan"
                  className="p-1 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-30 text-slate-300 cursor-pointer"
                >
                  <ArrowRight className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => setEditingScreenId(screen.id)}
                  title="Sunting skrin & blok"
                  className="p-1 rounded bg-indigo-600/20 hover:bg-indigo-600/40 text-indigo-300 cursor-pointer"
                >
                  <Edit3 className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteScreen(screen.id)}
                  title="Padam skrin"
                  className="p-1 rounded bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            </div>

            {/* Realistic Phone / Web Frame */}
            <div
              className={`bg-white text-slate-900 shadow-lg overflow-hidden flex flex-col ${
                storyboard.deviceMode === "MOBILE"
                  ? "rounded-[24px] border-[5px] border-slate-800 min-h-[340px]"
                  : "rounded-xl border-2 border-slate-700 min-h-[260px]"
              }`}
            >
              {/* Status Bar / Browser Bar */}
              {storyboard.deviceMode === "MOBILE" ? (
                <div className="px-4 py-1.5 flex items-center justify-between text-[9px] font-semibold text-slate-500 border-b border-slate-100">
                  <span>9:41</span>
                  <div className="w-14 h-2.5 rounded-full bg-slate-900" />
                  <span>5G 100%</span>
                </div>
              ) : (
                <div className="px-3 py-1.5 bg-slate-100 border-b border-slate-200 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-rose-400" />
                  <span className="w-2 h-2 rounded-full bg-amber-400" />
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  <span className="ml-2 text-[9px] text-slate-500 bg-white px-2 py-0.5 rounded border border-slate-200 truncate">
                    https://{storyboard.brandName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.app/{screen.template.toLowerCase()}
                  </span>
                </div>
              )}

              {/* Screen Blocks Canvas */}
              <div className="p-3 space-y-2.5 flex-1">
                {screen.blocks.map((blk) => (
                  <div key={blk.id}>{renderMiniBlock(blk, theme)}</div>
                ))}
              </div>

              {/* Mobile Bottom Nav */}
              {storyboard.deviceMode === "MOBILE" && screen.template !== "SPLASH" && screen.template !== "AUTH" && (
                <div className="px-4 py-1.5 border-t border-slate-100 flex items-center justify-between text-[9px] text-slate-400">
                  <span className={screen.template === "HOME" ? theme.text + " font-bold" : ""}>Utama</span>
                  <span className={screen.template === "CATALOG" ? theme.text + " font-bold" : ""}>Cari</span>
                  <span className={screen.template === "CHECKOUT" ? theme.text + " font-bold" : ""}>Pesanan</span>
                  <span className={screen.template === "PROFILE" ? theme.text + " font-bold" : ""}>Profil</span>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
