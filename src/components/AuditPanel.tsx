"use client";

import { useState } from "react";
import {
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
  Sparkles,
  ShieldAlert,
} from "lucide-react";
import { AnalysisResult, AuditStatus } from "@/types/brief";

interface AuditPanelProps {
  result: AnalysisResult;
  activeHighlightId: string | null;
  onSelectItem: (id: string) => void;
}

type FilterKey = "All" | AuditStatus | "Vague";

export function AuditPanel({
  result,
  activeHighlightId,
  onSelectItem,
}: AuditPanelProps) {
  const [filter, setFilter] = useState<FilterKey>("All");

  const filteredItems =
    filter === "Vague"
      ? []
      : filter === "All"
        ? result.auditItems
        : result.auditItems.filter((i) => i.status === filter);

  const showVague = filter === "All" || filter === "Vague";

  const clarityTone =
    result.stats.clarityScore >= 70
      ? {
          bar: "bg-emerald-600",
          badge: "bg-emerald-100 text-emerald-900",
        }
      : result.stats.clarityScore >= 35
        ? {
            bar: "bg-amber-500",
            badge: "bg-amber-100 text-amber-900",
          }
        : {
            bar: "bg-rose-600",
            badge: "bg-rose-100 text-rose-900",
          };

  return (
    <div className="space-y-4">
      {/* Scope Clarity Score */}
      <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Scope Clarity Score
            </span>
            <p className="text-xs text-slate-600">
              Based on verified confirmed dimensions minus unclear/vague penalties
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${clarityTone.badge}`}
            >
              {result.stats.clarityLabel}
            </span>
            <span className="text-xl font-extrabold text-slate-900 tabular-nums">
              {result.stats.clarityScore}%
            </span>
          </div>
        </div>
        <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className={`h-full rounded-full transition-all duration-300 ${clarityTone.bar}`}
            style={{ width: `${result.stats.clarityScore}%` }}
          />
        </div>
      </div>

      {result.mode === "fallback" && result.fallbackReason && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
          <div>
            <span className="font-semibold">Fallback Mode active:</span>{" "}
            {result.fallbackReason} Add <code className="rounded bg-amber-100 px-1 py-0.5">GEMINI_API_KEY</code> in{" "}
            <code className="rounded bg-amber-100 px-1 py-0.5">.env.local</code> for Gemini 2.5 Flash extraction.
          </div>
        </div>
      )}

      {result.stats.hallucinationsCaught > 0 && (
        <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-900">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-700" aria-hidden="true" />
          <span>
            <strong>Verifier protection:</strong> {result.stats.hallucinationsCaught}{" "}
            unverified quote(s) failed exact substring matching and were downgraded to{" "}
            <strong>Unclear</strong>.
          </span>
        </div>
      )}

      {/* Summary Counters */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <button
          type="button"
          onClick={() => setFilter(filter === "Confirmed" ? "All" : "Confirmed")}
          className={`rounded-xl border p-3 text-left transition ${
            filter === "Confirmed"
              ? "border-emerald-600 bg-emerald-50 ring-1 ring-emerald-600"
              : "border-slate-200 bg-white hover:border-emerald-300"
          }`}
        >
          <div className="flex items-center justify-between text-xs font-medium text-emerald-800">
            <span>Confirmed</span>
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          </div>
          <div className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">
            {result.stats.confirmed}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setFilter(filter === "Unclear" ? "All" : "Unclear")}
          className={`rounded-xl border p-3 text-left transition ${
            filter === "Unclear"
              ? "border-amber-600 bg-amber-50 ring-1 ring-amber-600"
              : "border-slate-200 bg-white hover:border-amber-300"
          }`}
        >
          <div className="flex items-center justify-between text-xs font-medium text-amber-800">
            <span>Unclear</span>
            <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
          </div>
          <div className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">
            {result.stats.unclear}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setFilter(filter === "Missing" ? "All" : "Missing")}
          className={`rounded-xl border p-3 text-left transition ${
            filter === "Missing"
              ? "border-slate-900 bg-slate-100 ring-1 ring-slate-900"
              : "border-slate-200 bg-white hover:border-slate-400"
          }`}
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-700">
            <span>Missing</span>
            <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
          </div>
          <div className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">
            {result.stats.missing}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setFilter(filter === "Vague" ? "All" : "Vague")}
          className={`rounded-xl border p-3 text-left transition ${
            filter === "Vague"
              ? "border-orange-600 bg-orange-50 ring-1 ring-orange-600"
              : "border-slate-200 bg-white hover:border-orange-300"
          }`}
        >
          <div className="flex items-center justify-between text-xs font-medium text-orange-800">
            <span>Vague Terms</span>
            <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
          </div>
          <div className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">
            {result.stats.vagueTerms}
          </div>
        </button>
      </div>

      {/* Filter Chips */}
      <div className="flex flex-wrap items-center gap-1.5">
        {(["All", "Confirmed", "Unclear", "Missing", "Vague"] as FilterKey[]).map(
          (key) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                filter === key
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              {key === "Vague" ? "Vague Terms" : key}
            </button>
          )
        )}
      </div>

      {/* Audit Cards */}
      <div className="space-y-3">
        {filteredItems.map((item) => {
          const isActive = activeHighlightId === item.id;
          const badgeStyle =
            item.status === "Confirmed"
              ? "bg-emerald-100 text-emerald-900 border-emerald-200"
              : item.status === "Unclear"
                ? "bg-amber-100 text-amber-900 border-amber-200"
                : "bg-slate-100 text-slate-800 border-slate-300";

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectItem(item.id)}
              className={`w-full rounded-xl border p-4 text-left transition ${
                isActive
                  ? "border-slate-900 bg-slate-50 ring-2 ring-slate-900/15"
                  : "border-slate-200 bg-white hover:border-slate-400"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {item.dimension}
                </span>
                <div className="flex items-center gap-1.5">
                  {!item.quoteVerified && (
                    <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-semibold text-rose-800">
                      Quote Unverified
                    </span>
                  )}
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badgeStyle}`}
                  >
                    {item.status}
                  </span>
                </div>
              </div>

              <p className="mt-2 text-sm font-medium text-slate-900">
                {item.summary}
              </p>

              {item.quote && (
                <blockquote className="mt-2 rounded-lg border-l-2 border-slate-300 bg-slate-50 px-3 py-1.5 text-xs italic text-slate-700">
                  &ldquo;{item.quote}&rdquo;
                </blockquote>
              )}

              {item.verificationWarning && (
                <p className="mt-2 text-xs font-medium text-rose-700">
                  {item.verificationWarning}
                </p>
              )}

              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                {item.riskExplanation}
              </p>
            </button>
          );
        })}

        {showVague && result.vagueTerms.length > 0 && (
          <div className="pt-2">
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
              Flagged Vague Buzzwords ({result.vagueTerms.length})
            </h3>
            <div className="space-y-2">
              {result.vagueTerms.map((hit) => {
                const isActive = activeHighlightId === hit.id;
                return (
                  <button
                    key={hit.id}
                    type="button"
                    onClick={() => onSelectItem(hit.id)}
                    className={`w-full rounded-xl border p-3.5 text-left transition ${
                      isActive
                        ? "border-amber-600 bg-amber-50 ring-2 ring-amber-600/20"
                        : "border-amber-200/80 bg-amber-50/40 hover:border-amber-400"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-950">
                        <AlertTriangle className="h-3.5 w-3.5 text-amber-700" aria-hidden="true" />
                        &ldquo;{hit.matchedText}&rdquo;
                      </span>
                      <span className="rounded-full bg-amber-200/70 px-2 py-0.5 text-[11px] font-semibold text-amber-900">
                        Scope-creep risk
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                      {hit.explanation}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
