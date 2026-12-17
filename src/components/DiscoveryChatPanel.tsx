"use client";

import React, { useState } from "react";
import {
  BookmarkPlus,
  Check,
  History,
  MessageSquare,
  RefreshCw,
  Rocket,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import type { IdeaDiscovery } from "@/types/discovery";

interface Props {
  discovery: IdeaDiscovery;
  contextTag: string | null;
  onClearContext: () => void;
  onSendMessage: (message: string, contextTag?: string) => Promise<void>;
  onHandleChange: (changeId: string, action: "APPLY_CHANGE" | "IGNORE_CHANGE") => Promise<void>;
  onAddNoteToPlan: (messageId: string) => Promise<void>;
  onProceedToStudioFull: () => Promise<void>;
  onRestoreVersion: (version: number) => Promise<void>;
  sending: boolean;
  proceeding?: boolean;
}

export default function DiscoveryChatPanel({
  discovery,
  contextTag,
  onClearContext,
  onSendMessage,
  onHandleChange,
  onAddNoteToPlan,
  onProceedToStudioFull,
  onRestoreVersion,
  sending,
  proceeding,
}: Props) {
  const [input, setInput] = useState("");
  const [showVersions, setShowVersions] = useState(false);
  const addedMessageIds = new Set(
    (discovery.chatPlanNotes || []).map((n) => n.messageId)
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim() || sending) return;
    const text = input.trim();
    setInput("");
    await onSendMessage(text, contextTag || undefined);
  }

  return (
    <div className="rounded-2xl bg-[#0d1428] border border-indigo-500/30 flex flex-col overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-2 bg-indigo-950/30">
        <div className="flex items-center gap-2 min-w-0">
          <MessageSquare className="w-4 h-4 text-indigo-400 shrink-0" />
          <div className="min-w-0">
            <div className="text-xs font-bold text-white truncate">Peti Mesej AI (Tanya &amp; Ubah Pelan)</div>
            <div className="text-[10px] text-slate-400 truncate">
              Tanya lebih lanjut tentang mana-mana jawapan atau cadang idea anda
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setShowVersions((v) => !v)}
          className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 cursor-pointer shrink-0"
        >
          <History className="w-3.5 h-3.5 text-amber-300" />
          Versi ({discovery.versions.length})
        </button>
      </div>

      {/* Plan Versions Drawer */}
      {showVersions && (
        <div className="p-3 bg-slate-950/90 border-b border-slate-800 space-y-2 max-h-48 overflow-y-auto">
          <div className="text-[10px] font-bold uppercase text-amber-300">
            Sejarah Versi Pelan (Boleh Kembali Ke Versi Lama)
          </div>
          {[...discovery.versions].reverse().map((v) => (
            <div
              key={v.version}
              className="flex items-center justify-between gap-2 p-2 rounded-lg bg-slate-900 border border-slate-800 text-xs"
            >
              <div className="min-w-0">
                <div className="font-semibold text-white truncate">{v.label}</div>
                <div className="text-[10px] text-slate-400">
                  {new Date(v.createdAt).toLocaleString("ms-MY")}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onRestoreVersion(v.version)}
                className="inline-flex items-center gap-1 text-[11px] px-2 py-1 rounded bg-slate-800 hover:bg-indigo-600 text-slate-200 cursor-pointer shrink-0"
              >
                <RotateCcw className="w-3 h-3" />
                Pulihkan
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Messages */}
      <div className="p-4 space-y-3 max-h-80 overflow-y-auto">
        {discovery.chatHistory.length === 0 ? (
          <div className="text-xs text-slate-400 space-y-2">
            <p>
              Klik <strong>&ldquo;Tanya AI tentang ini&rdquo;</strong> pada mana-mana kad masalah, kos, atau platform — atau taip soalan anda di bawah.
            </p>
            <div className="flex flex-wrap gap-1.5">
              {[
                "Kenapa anggaran kos pembangunan tinggi?",
                "Tukar platform kepada PWA supaya jimat kos",
                "Tambah ciri sistem mata ganjaran pelanggan",
              ].map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setInput(q)}
                  className="text-[11px] px-2.5 py-1 rounded-full bg-slate-900 hover:bg-slate-800 border border-slate-700 text-indigo-300 cursor-pointer"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        ) : (
          discovery.chatHistory.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col gap-1.5 ${
                msg.role === "user" ? "items-end" : "items-start"
              }`}
            >
              {msg.contextTag && msg.role === "user" && (
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                  Konteks: {msg.contextTag}
                </span>
              )}
              <div
                className={`max-w-[90%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed ${
                  msg.role === "user"
                    ? "bg-indigo-600 text-white"
                    : "bg-slate-900 border border-slate-800 text-slate-200"
                }`}
              >
                {msg.content}
              </div>

              {/* Action bar on EVERY AI explanation reply */}
              {msg.role === "assistant" && (
                <div className="flex flex-wrap items-center gap-2">
                  {addedMessageIds.has(msg.id) ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-1 rounded-lg">
                      <Check className="w-3.5 h-3.5" />
                      Ditambah Ke Pelan Projek
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={sending}
                      onClick={() => onAddNoteToPlan(msg.id)}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/35 border border-emerald-500/40 text-emerald-200 cursor-pointer transition"
                    >
                      <BookmarkPlus className="w-3.5 h-3.5" />
                      + Tambah Penjelasan Ini Ke Pelan Projek
                    </button>
                  )}
                </div>
              )}

              {/* Proposed Change Card (Controlled Loop) */}
              {msg.proposedChange && (
                <div className="max-w-[92%] p-3 rounded-xl bg-amber-500/10 border border-amber-500/40 space-y-2 text-xs">
                  <div className="flex items-center gap-1.5 font-semibold text-amber-200">
                    <Sparkles className="w-3.5 h-3.5" />
                    Cadangan Perubahan Pelan
                  </div>
                  <div className="text-amber-100/90">{msg.proposedChange.summary}</div>
                  {msg.proposedChange.applied ? (
                    <span className="inline-flex items-center gap-1 text-[11px] text-emerald-300 font-semibold">
                      <Check className="w-3.5 h-3.5" /> Perubahan telah diterapkan (Versi baharu disimpan)
                    </span>
                  ) : msg.proposedChange.ignored ? (
                    <span className="text-[11px] text-slate-400">Diabaikan</span>
                  ) : (
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => onHandleChange(msg.proposedChange!.id, "APPLY_CHANGE")}
                        className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-[11px] cursor-pointer"
                      >
                        ✓ Guna Perubahan Ini
                      </button>
                      <button
                        type="button"
                        onClick={() => onHandleChange(msg.proposedChange!.id, "IGNORE_CHANGE")}
                        className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] cursor-pointer"
                      >
                        Abaikan
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Input Bar + Direct Handoff to Studio Projek (Zon 1-4 Full Setup) */}
      <form onSubmit={handleSubmit} className="p-3 border-t border-slate-800 bg-slate-950/60 space-y-2.5">
        {contextTag && (
          <div className="inline-flex items-center gap-1.5 text-[11px] px-2.5 py-0.5 rounded-full bg-indigo-500/20 border border-indigo-500/40 text-indigo-200">
            <span>Bertanya tentang: {contextTag}</span>
            <button type="button" onClick={onClearContext} className="cursor-pointer hover:text-white">
              <X className="w-3 h-3" />
            </button>
          </div>
        )}
        <div className="flex gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Tanya AI penjelasan terperinci (cth: masalah skor 70+, kos, atau arah cadangan)..."
            className="flex-1 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-indigo-500"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-xs font-semibold text-white cursor-pointer shrink-0"
          >
            {sending ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
            Hantar
          </button>
        </div>

        <div className="pt-2 border-t border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="text-[11px] text-slate-400">
            Nota penjelasan AI dalam pelan:{" "}
            <strong className="text-emerald-300">{(discovery.chatPlanNotes || []).length} nota</strong>{" "}
            (disertakan dalam ZIP, PDF &amp; Studio Projek)
          </div>
          <button
            type="button"
            disabled={proceeding || sending}
            onClick={onProceedToStudioFull}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 hover:from-indigo-500 hover:to-fuchsia-500 disabled:opacity-50 text-xs font-bold text-white cursor-pointer shrink-0"
          >
            {proceeding ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Rocket className="w-3.5 h-3.5" />
            )}
            {proceeding
              ? "Menyediakan Setup Penuh..."
              : "Teruskan Ke Studio Projek (Zon 1–4 Setup Penuh)"}
          </button>
        </div>
      </form>
    </div>
  );
}
