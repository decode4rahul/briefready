"use client";

import { useState } from "react";
import { Copy, Check, ArrowUp, ArrowDown } from "lucide-react";
import { ClientQuestion } from "@/types/brief";

interface ClientQuestionsPanelProps {
  questions: ClientQuestion[];
  onToggleInclude: (id: string) => void;
  onUpdateQuestion: (id: string, text: string) => void;
  onMoveQuestion: (index: number, direction: "up" | "down") => void;
}

export function formatClientQuestionsMessage(questions: ClientQuestion[]): string {
  const included = questions.filter((q) => q.include);
  if (included.length === 0) {
    return "Hi! Thanks for sharing your project request. Let me know when you're free to confirm the remaining details.";
  }

  const lines = [
    "Hi! Thanks for sending this over. Before I lock in the timeline and quote, could you help confirm a few quick details?",
    "",
    ...included.map((q, idx) => `${idx + 1}. ${q.question}`),
    "",
    "Once we confirm these, I'll send over the finalized brief and next steps. Thanks!",
  ];

  return lines.join("\n");
}

export function ClientQuestionsPanel({
  questions,
  onToggleInclude,
  onUpdateQuestion,
  onMoveQuestion,
}: ClientQuestionsPanelProps) {
  const [copied, setCopied] = useState(false);

  const includedCount = questions.filter((q) => q.include).length;

  async function handleCopy() {
    const text = formatClientQuestionsMessage(questions);
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Clarifying Questions ({includedCount} selected)
          </h3>
          <p className="text-xs text-slate-600">
            Toggle, edit, or reorder questions to copy as a polite email or WhatsApp reply.
          </p>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              Copied!
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              Copy Ready-to-Send Message
            </>
          )}
        </button>
      </div>

      <div className="space-y-2.5">
        {questions.map((q, idx) => {
          const priorityStyle =
            q.priority === "High"
              ? "bg-rose-100 text-rose-800"
              : q.priority === "Medium"
                ? "bg-amber-100 text-amber-800"
                : "bg-slate-100 text-slate-700";

          return (
            <div
              key={q.id}
              className={`rounded-xl border p-3.5 transition ${
                q.include
                  ? "border-slate-200 bg-white"
                  : "border-slate-100 bg-slate-50/60 opacity-65"
              }`}
            >
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={q.include}
                    onChange={() => onToggleInclude(q.id)}
                    className="h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                    aria-label="Include question in message"
                  />
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${priorityStyle}`}
                  >
                    {q.priority}
                  </span>
                  <span className="text-[11px] font-medium text-slate-500">
                    {q.dimension}
                  </span>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => onMoveQuestion(idx, "up")}
                    className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-30"
                    aria-label="Move question up"
                  >
                    <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === questions.length - 1}
                    onClick={() => onMoveQuestion(idx, "down")}
                    className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-30"
                    aria-label="Move question down"
                  >
                    <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <textarea
                rows={2}
                value={q.question}
                onChange={(e) => onUpdateQuestion(q.id, e.target.value)}
                className="w-full resize-y rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-1.5 text-sm text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10"
              />
              <p className="mt-1.5 text-xs text-slate-500">{q.reason}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
