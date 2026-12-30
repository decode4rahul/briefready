"use client";

import { useState } from "react";
import {
  ArrowRight,
  Loader2,
  ShieldAlert,
  CheckCircle2,
  HelpCircle,
  Plus,
  X,
  SlidersHorizontal,
} from "lucide-react";
import { MAX_REQUEST_LENGTH, SamplePreset } from "@/types/brief";
import { SAMPLE_PRESETS } from "@/lib/presets";

interface RequestInputProps {
  value: string;
  customTerms: string[];
  loading: boolean;
  error: string | null;
  onChange: (value: string) => void;
  onAddCustomTerm: (term: string) => void;
  onRemoveCustomTerm: (term: string) => void;
  onAnalyze: () => void;
  onSelectPreset: (preset: SamplePreset) => void;
}

export function RequestInput({
  value,
  customTerms,
  loading,
  error,
  onChange,
  onAddCustomTerm,
  onRemoveCustomTerm,
  onAnalyze,
  onSelectPreset,
}: RequestInputProps) {
  const [showWatchlist, setShowWatchlist] = useState(false);
  const [termDraft, setTermDraft] = useState("");

  const remaining = MAX_REQUEST_LENGTH - value.length;
  const isOverLimit = remaining < 0;
  const canSubmit = value.trim().length > 0 && !isOverLimit && !loading;

  function handleAddTerm() {
    const trimmed = termDraft.trim();
    if (!trimmed) return;
    onAddCustomTerm(trimmed);
    setTermDraft("");
  }

  return (
    <section className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="mb-8 text-center">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-1 text-xs font-medium text-slate-700 shadow-xs">
          <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
          Strict Non-Invention Verification
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
          Turn messy client requests into{" "}
          <span className="underline decoration-amber-400 decoration-4 underline-offset-4">
            verified briefs
          </span>
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
          Paste a WhatsApp, Slack, or email message below. BriefReady extracts only what is actually written, flags vague scope-creep terms, and marks every missing decision as{" "}
          <span className="font-semibold text-slate-900">To be confirmed</span>.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor="client-request-input"
            className="text-sm font-semibold text-slate-900"
          >
            Paste client project request
          </label>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setShowWatchlist((v) => !v)}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              Custom Watchlist ({customTerms.length})
            </button>
            <span
              className={`text-xs font-medium tabular-nums ${
                isOverLimit
                  ? "text-red-700"
                  : value.length > MAX_REQUEST_LENGTH * 0.9
                    ? "text-amber-700"
                    : "text-slate-500"
              }`}
            >
              {value.length.toLocaleString()} / {MAX_REQUEST_LENGTH.toLocaleString()}
            </span>
          </div>
        </div>

        {showWatchlist && (
          <div className="mb-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
            <p className="text-xs font-medium text-slate-700">
              Custom red-flag terms (added on top of the 14 built-in vague buzzwords):
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {customTerms.map((term) => (
                <span
                  key={term}
                  className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-900"
                >
                  {term}
                  <button
                    type="button"
                    onClick={() => onRemoveCustomTerm(term)}
                    className="rounded-full p-0.5 hover:bg-amber-200"
                    aria-label={`Remove ${term}`}
                  >
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                </span>
              ))}
              {customTerms.length === 0 && (
                <span className="text-xs text-slate-500">
                  No custom terms yet (e.g., &ldquo;unlimited&rdquo;, &ldquo;urgent&rdquo;, &ldquo;quick tweak&rdquo;).
                </span>
              )}
            </div>
            <div className="mt-2 flex gap-2">
              <input
                type="text"
                value={termDraft}
                onChange={(e) => setTermDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddTerm();
                  }
                }}
                placeholder="Add custom red-flag word..."
                className="flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddTerm}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add
              </button>
            </div>
          </div>
        )}

        <textarea
          id="client-request-input"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Example: Hey, can you build a modern website quickly for our new bakery? Keep it simple and clean, we want to launch ASAP."
          rows={7}
          disabled={loading}
          className="w-full resize-y rounded-xl border border-slate-300 bg-slate-50/50 p-4 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10 disabled:opacity-60 sm:text-base"
        />

        {error && (
          <div
            role="alert"
            className="mt-3 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800"
          >
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-500">Try a sample:</span>
            {SAMPLE_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                disabled={loading}
                onClick={() => onSelectPreset(preset)}
                className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 transition hover:border-slate-400 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 disabled:opacity-50"
              >
                {preset.title}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={!canSubmit}
            onClick={onAnalyze}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Verifying Request...
              </>
            ) : (
              <>
                Analyze Request
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </>
            )}
          </button>
        </div>

        {loading && (
          <div className="mt-6 space-y-3 border-t border-slate-100 pt-5" aria-live="polite">
            <div className="h-4 w-1/3 animate-pulse rounded bg-slate-200" />
            <div className="h-3 w-full animate-pulse rounded bg-slate-100" />
            <div className="h-3 w-5/6 animate-pulse rounded bg-slate-100" />
            <div className="grid grid-cols-3 gap-3 pt-1">
              <div className="h-12 animate-pulse rounded-lg bg-slate-100" />
              <div className="h-12 animate-pulse rounded-lg bg-slate-100" />
              <div className="h-12 animate-pulse rounded-lg bg-slate-100" />
            </div>
          </div>
        )}
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200/80 bg-white p-4">
          <CheckCircle2 className="mb-2 h-5 w-5 text-emerald-700" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-slate-900">Verbatim Quote Verification</h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            Every Confirmed and Unclear item is checked as an exact substring inside the pasted message.
          </p>
        </div>
        <div className="rounded-xl border border-slate-200/80 bg-white p-4">
          <ShieldAlert className="mb-2 h-5 w-5 text-amber-700" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-slate-900">Vague-Term Scanner</h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            Deterministic regex checks catch buzzwords like &ldquo;modern&rdquo;, &ldquo;simple&rdquo;, and &ldquo;ASAP&rdquo; automatically.
          </p>
        </div>
        <div className="rounded-xl border border-slate-200/80 bg-white p-4">
          <HelpCircle className="mb-2 h-5 w-5 text-slate-700" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-slate-900">Zero Assumptions</h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            Unsettled details stay strictly marked as &ldquo;To be confirmed&rdquo; until you or the client decide.
          </p>
        </div>
      </div>
    </section>
  );
}
