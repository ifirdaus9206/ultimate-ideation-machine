"use client";

import React from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";

interface State {
  hasError: boolean;
  message: string;
}

export default class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || "Ralat paparan tidak dijangka telah berlaku.",
    };
  }

  componentDidCatch(error: Error) {
    console.error("[UIM ErrorBoundary]:", error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#060913] text-slate-100 flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl bg-[#0f172a] border border-rose-500/40 p-6 space-y-4 text-center">
            <div className="h-12 w-12 rounded-xl bg-rose-500/15 text-rose-400 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h2 className="text-base font-bold text-white">Ralat Paparan Dikesan</h2>
            <p className="text-xs text-slate-400 break-words">{this.state.message}</p>
            <div className="flex flex-wrap justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => this.setState({ hasError: false, message: "" })}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Cuba Semula
              </button>
              <button
                type="button"
                onClick={() => {
                  try {
                    localStorage.removeItem("uim_v3_discovery_history");
                  } catch {}
                  window.location.reload();
                }}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
              >
                Reset Cache &amp; Muat Semula
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
