"use client";

import { useState } from "react";
import { Copy, Check, FileCode2, FileText, MessageSquare, Printer } from "lucide-react";
import { AnalysisResult, BriefField, ChecklistItem, ClientQuestion } from "@/types/brief";
import { formatClientQuestionsMessage } from "@/components/ClientQuestionsPanel";

interface ExportBarProps {
  result: AnalysisResult;
  briefFields: BriefField[];
  checklist: ChecklistItem[];
  questions: ClientQuestion[];
}

type CopiedKind = "markdown" | "plain" | "questions" | null;

function buildMarkdownBrief(
  briefFields: BriefField[],
  checklist: ChecklistItem[],
  clarityScore: number,
  clarityLabel: string
): string {
  const lines: string[] = [
    "# Project Brief (BriefReady)",
    `> Scope Clarity Score: **${clarityScore}% (${clarityLabel})**`,
    "",
  ];
  for (const field of briefFields) {
    lines.push(`## ${field.label}`);
    lines.push(field.value);
    lines.push("");
  }
  lines.push("## Deliverables Checklist");
  if (checklist.length === 0) {
    lines.push("- [ ] To be confirmed");
  } else {
    for (const item of checklist) {
      lines.push(`- [${item.checked ? "x" : " "}] ${item.text}`);
    }
  }
  return lines.join("\n");
}

function buildPlainTextBrief(
  briefFields: BriefField[],
  checklist: ChecklistItem[],
  clarityScore: number,
  clarityLabel: string
): string {
  const lines: string[] = [
    "PROJECT BRIEF",
    "=============",
    `Scope Clarity Score: ${clarityScore}% (${clarityLabel})`,
    "",
  ];
  for (const field of briefFields) {
    lines.push(`${field.label.toUpperCase()}: ${field.value}`);
  }
  lines.push("", "DELIVERABLES CHECKLIST:");
  if (checklist.length === 0) {
    lines.push("- To be confirmed");
  } else {
    for (const item of checklist) {
      lines.push(`${item.checked ? "[x]" : "[ ]"} ${item.text}`);
    }
  }
  return lines.join("\n");
}

export function ExportBar({
  result,
  briefFields,
  checklist,
  questions,
}: ExportBarProps) {
  const [copied, setCopied] = useState<CopiedKind>(null);

  async function copy(kind: Exclude<CopiedKind, null>) {
    const content =
      kind === "markdown"
        ? buildMarkdownBrief(
            briefFields,
            checklist,
            result.stats.clarityScore,
            result.stats.clarityLabel
          )
        : kind === "plain"
          ? buildPlainTextBrief(
              briefFields,
              checklist,
              result.stats.clarityScore,
              result.stats.clarityLabel
            )
          : formatClientQuestionsMessage(questions);

    await navigator.clipboard.writeText(content);
    setCopied(kind);
    setTimeout(() => setCopied(null), 2000);
  }

  return (
    <div className="no-print mt-4 flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-xs">
      <span className="mr-1 text-xs font-semibold text-slate-500">Export:</span>

      <button
        type="button"
        onClick={() => copy("markdown")}
        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition hover:bg-slate-50"
      >
        {copied === "markdown" ? (
          <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
        ) : (
          <FileCode2 className="h-3.5 w-3.5 text-slate-600" aria-hidden="true" />
        )}
        {copied === "markdown" ? "Copied!" : "Copy Full Brief (Markdown)"}
      </button>

      <button
        type="button"
        onClick={() => copy("plain")}
        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition hover:bg-slate-50"
      >
        {copied === "plain" ? (
          <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
        ) : (
          <FileText className="h-3.5 w-3.5 text-slate-600" aria-hidden="true" />
        )}
        {copied === "plain" ? "Copied!" : "Copy Brief (Plain Text)"}
      </button>

      <button
        type="button"
        onClick={() => copy("questions")}
        className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800"
      >
        {copied === "questions" ? (
          <Check className="h-3.5 w-3.5" aria-hidden="true" />
        ) : (
          <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
        )}
        {copied === "questions" ? "Copied!" : "Copy Client Questions"}
      </button>

      <button
        type="button"
        onClick={() => window.print()}
        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition hover:bg-slate-50"
      >
        <Printer className="h-3.5 w-3.5 text-slate-600" aria-hidden="true" />
        Print / Save PDF
      </button>

      {copied && (
        <span
          role="status"
          aria-live="polite"
          className="ml-auto inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800"
        >
          <Copy className="h-3 w-3" aria-hidden="true" />
          Copied to clipboard!
        </span>
      )}
    </div>
  );
}
