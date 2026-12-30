"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { FileText, MessageSquarePlus, Pencil, RotateCcw, Loader2, X } from "lucide-react";
import { AuditItem, MAX_REQUEST_LENGTH, VagueTermHit } from "@/types/brief";

interface SourceHighlighterProps {
  rawRequest: string;
  auditItems: AuditItem[];
  vagueTerms: VagueTermHit[];
  activeHighlightId: string | null;
  mergingReply?: boolean;
  onSelectHighlight: (id: string) => void;
  onEditOriginal: () => void;
  onAppendFollowUp: (replyText: string) => void;
}

interface HighlightSpan {
  id: string;
  start: number;
  end: number;
  kind: "confirmed" | "unclear" | "vague";
  label: string;
}

export function SourceHighlighter({
  rawRequest,
  auditItems,
  vagueTerms,
  activeHighlightId,
  mergingReply = false,
  onSelectHighlight,
  onEditOriginal,
  onAppendFollowUp,
}: SourceHighlighterProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [replyOpen, setReplyOpen] = useState(false);
  const [replyText, setReplyText] = useState("");

  const segments = useMemo(() => {
    const spans: HighlightSpan[] = [];

    for (const item of auditItems) {
      if (
        item.quoteVerified &&
        item.startIndex !== null &&
        item.endIndex !== null &&
        item.endIndex > item.startIndex
      ) {
        spans.push({
          id: item.id,
          start: item.startIndex,
          end: item.endIndex,
          kind: item.status === "Confirmed" ? "confirmed" : "unclear",
          label: `${item.dimension} (${item.status})`,
        });
      }
    }

    for (const v of vagueTerms) {
      const alreadyCovered = spans.some(
        (s) => s.start <= v.startIndex && s.end >= v.endIndex && s.kind === "unclear"
      );
      if (!alreadyCovered) {
        spans.push({
          id: v.id,
          start: v.startIndex,
          end: v.endIndex,
          kind: "vague",
          label: `Vague term: "${v.matchedText}"`,
        });
      }
    }

    spans.sort((a, b) => a.start - b.start || a.end - a.start - (b.end - b.start));

    const nonOverlapping: HighlightSpan[] = [];
    let cursor = 0;
    for (const s of spans) {
      if (s.start >= cursor) {
        nonOverlapping.push(s);
        cursor = s.end;
      }
    }

    const parts: Array<{
      text: string;
      span?: HighlightSpan;
    }> = [];

    let pos = 0;
    for (const s of nonOverlapping) {
      if (s.start > pos) {
        parts.push({ text: rawRequest.slice(pos, s.start) });
      }
      parts.push({
        text: rawRequest.slice(s.start, s.end),
        span: s,
      });
      pos = s.end;
    }
    if (pos < rawRequest.length) {
      parts.push({ text: rawRequest.slice(pos) });
    }

    return parts;
  }, [rawRequest, auditItems, vagueTerms]);

  useEffect(() => {
    if (!activeHighlightId || !containerRef.current) return;
    const el = containerRef.current.querySelector(
      `[data-highlight-id="${CSS.escape(activeHighlightId)}"]`
    );
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [activeHighlightId]);

  const combinedLength =
    rawRequest.length + replyText.trim().length + "\n\nClient Follow-Up:\n".length;
  const tooLong = combinedLength > MAX_REQUEST_LENGTH;

  function handleSubmitReply() {
    const trimmed = replyText.trim();
    if (!trimmed || tooLong || mergingReply) return;
    onAppendFollowUp(trimmed);
    setReplyText("");
    setReplyOpen(false);
  }

  return (
    <div className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3">
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-slate-600" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-slate-900">
            Original Client Request
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setReplyOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
          >
            <MessageSquarePlus className="h-3.5 w-3.5" aria-hidden="true" />
            Add Client Reply
          </button>
          <button
            type="button"
            onClick={onEditOriginal}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            Edit Original &amp; Re-run
          </button>
        </div>
      </div>

      {replyOpen && (
        <div className="border-b border-slate-200 bg-slate-50 p-3.5">
          <div className="mb-1.5 flex items-center justify-between">
            <label
              htmlFor="follow-up-reply-input"
              className="text-xs font-semibold text-slate-800"
            >
              Paste client&apos;s follow-up reply to resolve &ldquo;To be confirmed&rdquo; gaps
            </label>
            <button
              type="button"
              onClick={() => setReplyOpen(false)}
              className="rounded p-0.5 text-slate-400 hover:text-slate-700"
              aria-label="Close follow-up panel"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <textarea
            id="follow-up-reply-input"
            rows={3}
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            placeholder="Example: Let's do 4 pages (Home, Menu, Order, Contact), launch by June 10, 2027, budget is $2,500, and our bakery manager will send photos."
            className="w-full resize-y rounded-lg border border-slate-300 bg-white p-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
          />
          <div className="mt-2 flex items-center justify-between gap-2">
            <span className={`text-[11px] ${tooLong ? "font-semibold text-red-700" : "text-slate-500"}`}>
              Total thread: {combinedLength.toLocaleString()} / {MAX_REQUEST_LENGTH.toLocaleString()} chars
            </span>
            <button
              type="button"
              disabled={!replyText.trim() || tooLong || mergingReply}
              onClick={handleSubmitReply}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              {mergingReply ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  Re-verifying...
                </>
              ) : (
                "Merge & Re-verify"
              )}
            </button>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 bg-slate-50/70 px-4 py-2 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-xs bg-emerald-200 ring-1 ring-emerald-500/40" />
          Confirmed
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-xs bg-amber-200 ring-1 ring-amber-500/50" />
          Unclear / Vague
        </span>
        <span className="ml-auto hidden items-center gap-1 text-[11px] text-slate-500 sm:inline-flex">
          <RotateCcw className="h-3 w-3" aria-hidden="true" />
          Click any audit card to jump here
        </span>
      </div>

      <div
        ref={containerRef}
        className="flex-1 overflow-y-auto whitespace-pre-wrap p-4 text-sm leading-7 text-slate-800 sm:p-5 sm:text-[15px]"
      >
        {segments.map((part, idx) => {
          if (!part.span) {
            return <span key={idx}>{part.text}</span>;
          }
          const isActive = activeHighlightId === part.span.id;
          const colorClass =
            part.span.kind === "confirmed"
              ? isActive
                ? "bg-emerald-300 text-emerald-950 ring-2 ring-emerald-700"
                : "bg-emerald-100 text-emerald-950 hover:bg-emerald-200"
              : isActive
                ? "bg-amber-300 text-amber-950 ring-2 ring-amber-700"
                : "bg-amber-100 text-amber-950 underline decoration-amber-500/70 decoration-wavy underline-offset-4 hover:bg-amber-200";

          return (
            <mark
              key={idx}
              data-highlight-id={part.span.id}
              onClick={() => onSelectHighlight(part.span!.id)}
              title={part.span.label}
              className={`cursor-pointer rounded px-0.5 transition ${colorClass}`}
            >
              {part.text}
            </mark>
          );
        })}
      </div>
    </div>
  );
}
