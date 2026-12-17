"use client";

import React, { useState } from "react";
import {
  ArrowRight,
  Check,
  Copy,
  Database,
  FileCode2,
  GitBranch,
  Globe,
  Network,
  Server,
} from "lucide-react";
import type { IdeaDiscovery, ProjectBlueprint } from "@/types/discovery";

interface Props {
  discovery: IdeaDiscovery;
}

function safeText(v: unknown, fallback = ""): string {
  if (typeof v === "string") return v;
  if (v === null || v === undefined) return fallback;
  return typeof v === "object" ? JSON.stringify(v) : String(v);
}

function safeArr<T>(v: unknown): T[] {
  return Array.isArray(v) ? (v as T[]) : [];
}

export default function MasterBigMap({ discovery }: Props) {
  const [copiedMermaid, setCopiedMermaid] = useState(false);
  const bp = discovery.blueprint;
  if (!bp) return null;

  const sitemap = safeArr<ProjectBlueprint["sitemap"][number]>(bp.sitemap);
  const widgets = safeArr<ProjectBlueprint["dashboardLayout"]["widgets"][number]>(
    bp.dashboardLayout?.widgets
  );
  const apis = safeArr<ProjectBlueprint["apiContracts"][number]>(bp.apiContracts);
  const tables = safeArr<ProjectBlueprint["dataModel"][number]>(bp.dataModel);
  const tasks = safeArr<ProjectBlueprint["tasks"][number]>(bp.tasks);

  const mermaidLines = [
    "flowchart LR",
    ...sitemap.map(
      (s, i) => `  S${i}["${safeText(s.screenName)}\\n(${safeText(s.route)})"]`
    ),
    ...sitemap.slice(0, -1).map((_, i) => `  S${i} --> S${i + 1}`),
    ...apis.map((a, i) => `  A${i}["${safeText(a.method)} ${safeText(a.path)}"]`),
    ...tables.map((t, i) => `  D${i}[("${safeText(t.table)}")]`),
    ...(sitemap.length > 0 && apis.length > 0
      ? apis.map((_, i) => `  S${Math.min(2, sitemap.length - 1)} --> A${i}`)
      : []),
    ...(apis.length > 0 && tables.length > 0
      ? tables.map((_, i) => `  A${i % apis.length} --> D${i}`)
      : []),
  ].join("\n");

  return (
    <div className="rounded-2xl bg-gradient-to-br from-slate-950 via-[#0d1529] to-slate-950 border border-sky-500/35 p-4 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-sky-300 bg-sky-500/15 border border-sky-500/30 px-2.5 py-0.5 rounded-full">
            <Network className="w-3.5 h-3.5" />
            Peta Besar Pembangunan (Master Big Map · Serahan Pembangun Lanjut)
          </div>
          <h3 className="text-base sm:text-lg font-bold text-white mt-1">
            Peta Menyeluruh: Prototaip Skrin → Komponen Kod → API → Pangkalan Data
          </h3>
          <p className="text-xs text-slate-400">
            Menghubungkan setiap halaman prototaip anda dengan fail kod, endpoint API, dan jadual data.
            Disertakan secara automatik sebagai <code>docs/09-master-big-map.md</code> di dalam Starter Kit ZIP.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            navigator.clipboard?.writeText(mermaidLines);
            setCopiedMermaid(true);
            setTimeout(() => setCopiedMermaid(false), 1800);
          }}
          className="inline-flex items-center gap-1.5 text-xs px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-semibold cursor-pointer self-start sm:self-auto shrink-0"
        >
          {copiedMermaid ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          {copiedMermaid ? "Mermaid Disalin!" : "Salin Diagram Mermaid"}
        </button>
      </div>

      {/* 4-Column Connected Master Architecture Map */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3.5">
        {/* Column 1: Screens & Navigation */}
        <div className="rounded-xl bg-slate-900/80 border border-indigo-500/35 p-3.5 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-bold text-indigo-300">
            <Globe className="w-4 h-4" />
            1. Halaman &amp; Aliran ({sitemap.length})
          </div>
          <div className="space-y-2">
            {sitemap.map((s, i) => (
              <div key={`${safeText(s.route)}-${i}`} className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 text-xs">
                <div className="flex items-center justify-between gap-1">
                  <span className="font-bold text-white truncate">{i + 1}. {safeText(s.screenName)}</span>
                  <ArrowRight className="w-3 h-3 text-indigo-400 shrink-0" />
                </div>
                <div className="font-mono text-[10px] text-emerald-300">{safeText(s.route)}</div>
                <div className="font-mono text-[10px] text-slate-400 truncate">{safeText(s.filePath)}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Column 2: Dashboard Widgets & UI Components */}
        <div className="rounded-xl bg-slate-900/80 border border-emerald-500/35 p-3.5 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-bold text-emerald-300">
            <FileCode2 className="w-4 h-4" />
            2. Komponen &amp; Widget ({widgets.length})
          </div>
          <div className="space-y-2">
            {widgets.map((w, i) => (
              <div key={i} className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 text-xs">
                <div className="font-bold text-white">{safeText(w.name)}</div>
                <div className="text-[10px] text-slate-400">{safeText(w.location)}</div>
                <div className="font-mono text-[10px] text-sky-300 truncate mt-0.5">{safeText(w.componentFile)}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Column 3: API Endpoints */}
        <div className="rounded-xl bg-slate-900/80 border border-amber-500/35 p-3.5 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
            <Server className="w-4 h-4" />
            3. Kontrak API ({apis.length})
          </div>
          <div className="space-y-2">
            {apis.map((a, i) => (
              <div key={i} className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 text-xs">
                <div className="font-mono font-bold text-amber-300">
                  {safeText(a.method)} <span className="text-white">{safeText(a.path)}</span>
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5 truncate">In: {safeText(a.input)}</div>
                <div className="text-[10px] text-emerald-300/90 truncate">Out: {safeText(a.output)}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Column 4: Database Tables & Handoff Tasks */}
        <div className="rounded-xl bg-slate-900/80 border border-rose-500/35 p-3.5 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-bold text-rose-300">
            <Database className="w-4 h-4" />
            4. Data ({tables.length}) &amp; Tugasan ({tasks.length})
          </div>
          <div className="space-y-2">
            {tables.map((t, i) => (
              <div key={i} className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 text-xs">
                <div className="font-mono font-bold text-rose-300">{safeText(t.table)}</div>
                <div className="text-[10px] text-slate-400">{safeText(t.relations)}</div>
              </div>
            ))}
            <div className="pt-2 border-t border-slate-800 space-y-1">
              <div className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-300 uppercase">
                <GitBranch className="w-3 h-3" /> Urutan Serahan Pembangun:
              </div>
              {tasks.map((tk, i) => (
                <div key={i} className="text-[11px] text-slate-300 truncate">
                  <span className="font-mono text-emerald-300 font-bold">{safeText(tk.id)}</span> {safeText(tk.title)}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
