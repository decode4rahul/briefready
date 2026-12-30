"use client";

import { useState, useRef, useEffect } from "react";
import { ShieldCheck, Sparkles, ChevronDown, Trash2, FileCheck2 } from "lucide-react";
import { SAMPLE_PRESETS } from "@/lib/presets";
import { AnalysisMode, SamplePreset } from "@/types/brief";

interface HeaderProps {
  mode?: AnalysisMode;
  hasSession: boolean;
  onLoadPreset: (preset: SamplePreset) => void;
  onClearSession: () => void;
}

export function Header({
  mode,
  hasSession,
  onLoadPreset,
  onClearSession,
}: HeaderProps) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-white shadow-sm">
            <FileCheck2 className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-lg font-bold tracking-tight text-slate-900">
                BriefReady
              </span>
              {mode && (
                <span
                  className={
                    mode === "ai"
                      ? "inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800 ring-1 ring-inset ring-emerald-600/20"
                      : "inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800 ring-1 ring-inset ring-amber-600/25"
                  }
                >
                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                  {mode === "ai" ? "AI Mode (Gemini 2.5)" : "Fallback Mode"}
                </span>
              )}
            </div>
            <p className="hidden text-xs text-slate-600 sm:block">
              Zero-hallucination project brief auditor
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span
            className="hidden items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700 md:inline-flex"
            title="Requests are analyzed statelessly and saved only in your browser localStorage."
          >
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
            Stateless — not stored on server
          </span>

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-800 shadow-xs transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
              aria-expanded={open}
              aria-haspopup="menu"
            >
              Load Sample
              <ChevronDown className="h-4 w-4 text-slate-500" aria-hidden="true" />
            </button>

            {open && (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-72 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg ring-1 ring-black/5"
              >
                <div className="border-b border-slate-100 bg-slate-50 px-3 py-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Sample Client Requests
                </div>
                {SAMPLE_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onLoadPreset(preset);
                      setOpen(false);
                    }}
                    className="flex w-full flex-col items-start px-3 py-2.5 text-left transition hover:bg-slate-50 focus-visible:bg-slate-100 focus-visible:outline-none"
                  >
                    <div className="flex w-full items-center justify-between">
                      <span className="text-sm font-semibold text-slate-900">
                        {preset.title}
                      </span>
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
                        {preset.channel}
                      </span>
                    </div>
                    <span className="mt-0.5 text-xs text-slate-600">
                      {preset.subtitle}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {hasSession && (
            <button
              type="button"
              onClick={onClearSession}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:border-red-300 hover:bg-red-50 hover:text-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
              title="Clear local session data"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Clear Session</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
