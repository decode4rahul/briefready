"use client";

import { useEffect, useState } from "react";
import { ClipboardCheck, HelpCircle, SearchCheck } from "lucide-react";
import { Header } from "@/components/Header";
import { RequestInput } from "@/components/RequestInput";
import { SourceHighlighter } from "@/components/SourceHighlighter";
import { AuditPanel } from "@/components/AuditPanel";
import { EditableBriefPanel } from "@/components/EditableBriefPanel";
import { ClientQuestionsPanel } from "@/components/ClientQuestionsPanel";
import { ExportBar } from "@/components/ExportBar";
import {
  AnalysisResult,
  BriefField,
  ChecklistItem,
  ClientQuestion,
  SamplePreset,
  UNRESOLVED_LABEL,
} from "@/types/brief";
import { runFallbackAnalyzer } from "@/lib/fallbackAnalyzer";

const STORAGE_KEY = "briefready_session_v1";

type WorkspaceTab = "audit" | "brief" | "questions";

interface StoredSession {
  rawInput: string;
  customTerms?: string[];
  result: AnalysisResult | null;
  briefFields: BriefField[];
  checklist: ChecklistItem[];
  questions: ClientQuestion[];
}

export default function HomePage() {
  const [rawInput, setRawInput] = useState("");
  const [customTerms, setCustomTerms] = useState<string[]>([]);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [briefFields, setBriefFields] = useState<BriefField[]>([]);
  const [checklist, setChecklist] = useState<ChecklistItem[]>([]);
  const [questions, setQuestions] = useState<ClientQuestion[]>([]);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("audit");
  const [activeHighlightId, setActiveHighlightId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [mergingReply, setMergingReply] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  // Restore session from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as StoredSession;
        setRawInput(parsed.rawInput || "");
        if (Array.isArray(parsed.customTerms)) {
          setCustomTerms(parsed.customTerms);
        }
        if (parsed.result) {
          setResult(parsed.result);
          setBriefFields(parsed.briefFields || parsed.result.briefFields);
          setChecklist(parsed.checklist || parsed.result.checklist);
          setQuestions(parsed.questions || parsed.result.clientQuestions);
        }
      }
    } catch {
      // Ignore corrupt localStorage entries
    } finally {
      setHydrated(true);
    }
  }, []);

  // Autosave session to localStorage
  useEffect(() => {
    if (!hydrated) return;
    try {
      if (!rawInput && !result && customTerms.length === 0) {
        localStorage.removeItem(STORAGE_KEY);
        return;
      }
      const payload: StoredSession = {
        rawInput,
        customTerms,
        result,
        briefFields,
        checklist,
        questions,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota errors
    }
  }, [hydrated, rawInput, customTerms, result, briefFields, checklist, questions]);

  async function handleAnalyze(textOverride?: string, isFollowUp = false) {
    const text = (textOverride ?? rawInput).trim();
    if (!text) {
      setError("Please paste a client project request first.");
      return;
    }

    if (isFollowUp) {
      setMergingReply(true);
    } else {
      setLoading(true);
    }
    setError(null);
    setActiveHighlightId(null);

    try {
      let analysis: AnalysisResult | null = null;

      try {
        const res = await fetch("/api/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text, customTerms }),
        });

        const rawBody = await res.text();
        let parsedBody: Record<string, unknown> | null = null;
        try {
          parsedBody = JSON.parse(rawBody) as Record<string, unknown>;
        } catch {
          parsedBody = null;
        }

        if (res.status === 400) {
          throw new Error(
            (typeof parsedBody?.error === "string" && parsedBody.error) ||
              "Invalid project request input."
          );
        }

        if (!res.ok || !parsedBody) {
          analysis = runFallbackAnalyzer(
            text,
            "API endpoint unavailable in this browser session — running local deterministic Fallback Mode.",
            customTerms
          );
        } else {
          analysis = parsedBody as unknown as AnalysisResult;
        }
      } catch (fetchErr) {
        if (
          fetchErr instanceof Error &&
          (fetchErr.message.includes("Invalid project request") ||
            fetchErr.message.includes("too long") ||
            fetchErr.message.includes("Please paste"))
        ) {
          throw fetchErr;
        }
        analysis = runFallbackAnalyzer(
          text,
          "Network offline or API unreachable — running local deterministic Fallback Mode.",
          customTerms
        );
      }

      // Preserve user-edited brief fields and user-added checklist items on follow-up merge
      if (isFollowUp) {
        const userEditedMap = new Map(
          briefFields.filter((f) => f.userEdited).map((f) => [f.key, f])
        );
        const mergedFields = analysis.briefFields.map((field) => {
          const edited = userEditedMap.get(field.key);
          return edited && edited.resolved ? edited : field;
        });
        const userAddedChecklist = checklist.filter((c) => c.origin === "user");
        setBriefFields(mergedFields);
        setChecklist([...analysis.checklist, ...userAddedChecklist]);
      } else {
        setBriefFields(analysis.briefFields);
        setChecklist(analysis.checklist);
      }

      setResult(analysis);
      setRawInput(analysis.rawRequest);
      setQuestions(analysis.clientQuestions);
      setActiveTab("audit");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
      setMergingReply(false);
    }
  }

  function handleAppendFollowUp(replyText: string) {
    if (!result) return;
    const combined = `${result.rawRequest}\n\nClient Follow-Up:\n${replyText}`;
    handleAnalyze(combined, true);
  }

  function handleAddCustomTerm(term: string) {
    setCustomTerms((prev) => {
      if (prev.some((t) => t.toLowerCase() === term.toLowerCase())) return prev;
      return [...prev, term];
    });
  }

  function handleRemoveCustomTerm(term: string) {
    setCustomTerms((prev) => prev.filter((t) => t !== term));
  }

  function handleLoadPreset(preset: SamplePreset) {
    setRawInput(preset.text);
    setError(null);
    if (result) {
      setResult(null);
      setActiveHighlightId(null);
    }
  }

  function handleClearSession() {
    setRawInput("");
    setResult(null);
    setBriefFields([]);
    setChecklist([]);
    setQuestions([]);
    setActiveHighlightId(null);
    setError(null);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }

  function handleUpdateField(key: BriefField["key"], value: string) {
    setBriefFields((prev) =>
      prev.map((field) => {
        if (field.key !== key) return field;
        const resolved =
          value.trim().length > 0 &&
          value.trim().toLowerCase() !== UNRESOLVED_LABEL.toLowerCase();
        return {
          ...field,
          value,
          resolved,
          userEdited: true,
        };
      })
    );
  }

  function handleToggleChecklist(id: string) {
    setChecklist((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, checked: !item.checked } : item
      )
    );
  }

  function handleUpdateChecklistText(id: string, text: string) {
    setChecklist((prev) =>
      prev.map((item) => (item.id === id ? { ...item, text } : item))
    );
  }

  function handleAddChecklistItem(text: string) {
    setChecklist((prev) => [
      ...prev,
      {
        id: `user-check-${Date.now()}`,
        text,
        checked: false,
        origin: "user",
      },
    ]);
  }

  function handleDeleteChecklistItem(id: string) {
    setChecklist((prev) => prev.filter((item) => item.id !== id));
  }

  function handleToggleQuestion(id: string) {
    setQuestions((prev) =>
      prev.map((q) => (q.id === id ? { ...q, include: !q.include } : q))
    );
  }

  function handleUpdateQuestion(id: string, text: string) {
    setQuestions((prev) =>
      prev.map((q) => (q.id === id ? { ...q, question: text } : q))
    );
  }

  function handleMoveQuestion(index: number, direction: "up" | "down") {
    setQuestions((prev) => {
      const next = [...prev];
      const target = direction === "up" ? index - 1 : index + 1;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Header
        mode={result?.mode}
        hasSession={Boolean(rawInput || result)}
        onLoadPreset={handleLoadPreset}
        onClearSession={handleClearSession}
      />

      {!result ? (
        <main>
          <RequestInput
            value={rawInput}
            customTerms={customTerms}
            loading={loading}
            error={error}
            onChange={setRawInput}
            onAddCustomTerm={handleAddCustomTerm}
            onRemoveCustomTerm={handleRemoveCustomTerm}
            onAnalyze={() => handleAnalyze()}
            onSelectPreset={handleLoadPreset}
          />
        </main>
      ) : (
        <>
          <main className="no-print mx-auto max-w-7xl px-4 py-5 sm:px-6">
            {/* Responsive Split-Screen Workspace: stacked on mobile, 40% / 60% on desktop */}
            <div className="grid gap-5 lg:grid-cols-12 lg:items-start">
              {/* Left Pane (40% ~ 5 cols) */}
              <div className="lg:sticky lg:top-20 lg:col-span-5 lg:max-h-[calc(100vh-6.5rem)]">
                <SourceHighlighter
                  rawRequest={result.rawRequest}
                  auditItems={result.auditItems}
                  vagueTerms={result.vagueTerms}
                  activeHighlightId={activeHighlightId}
                  mergingReply={mergingReply}
                  onSelectHighlight={(id) => {
                    setActiveHighlightId(id);
                    setActiveTab("audit");
                  }}
                  onEditOriginal={() => {
                    setRawInput(result.rawRequest);
                    setResult(null);
                    setActiveHighlightId(null);
                  }}
                  onAppendFollowUp={handleAppendFollowUp}
                />
              </div>

              {/* Right Pane (60% ~ 7 cols) */}
              <div className="lg:col-span-7">
                <div
                  role="tablist"
                  aria-label="BriefReady Workspace Tabs"
                  className="mb-4 flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xs"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === "audit"}
                    onClick={() => setActiveTab("audit")}
                    className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition sm:text-sm ${
                      activeTab === "audit"
                        ? "bg-slate-900 text-white shadow-xs"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    }`}
                  >
                    <SearchCheck className="h-4 w-4" aria-hidden="true" />
                    Audit Breakdown
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === "brief"}
                    onClick={() => setActiveTab("brief")}
                    className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition sm:text-sm ${
                      activeTab === "brief"
                        ? "bg-slate-900 text-white shadow-xs"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    }`}
                  >
                    <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                    Brief &amp; Checklist
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === "questions"}
                    onClick={() => setActiveTab("questions")}
                    className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition sm:text-sm ${
                      activeTab === "questions"
                        ? "bg-slate-900 text-white shadow-xs"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    }`}
                  >
                    <HelpCircle className="h-4 w-4" aria-hidden="true" />
                    Client Questions
                  </button>
                </div>

                <div className="min-h-[420px]">
                  {activeTab === "audit" && (
                    <AuditPanel
                      result={result}
                      activeHighlightId={activeHighlightId}
                      onSelectItem={(id) => setActiveHighlightId(id)}
                    />
                  )}

                  {activeTab === "brief" && (
                    <EditableBriefPanel
                      briefFields={briefFields}
                      checklist={checklist}
                      onUpdateField={handleUpdateField}
                      onToggleChecklist={handleToggleChecklist}
                      onUpdateChecklistText={handleUpdateChecklistText}
                      onAddChecklistItem={handleAddChecklistItem}
                      onDeleteChecklistItem={handleDeleteChecklistItem}
                    />
                  )}

                  {activeTab === "questions" && (
                    <ClientQuestionsPanel
                      questions={questions}
                      onToggleInclude={handleToggleQuestion}
                      onUpdateQuestion={handleUpdateQuestion}
                      onMoveQuestion={handleMoveQuestion}
                    />
                  )}
                </div>

                <ExportBar
                  result={result}
                  briefFields={briefFields}
                  checklist={checklist}
                  questions={questions}
                />
              </div>
            </div>
          </main>

          {/* Print-only clean brief view for Save as PDF */}
          <section className="print-only hidden p-8 text-black">
            <h1 className="text-2xl font-bold">Project Brief — BriefReady</h1>
            <p className="mt-1 text-sm text-slate-600">
              Scope Clarity Score: {result.stats.clarityScore}% ({result.stats.clarityLabel})
            </p>
            <hr className="my-4 border-slate-300" />

            <div className="space-y-4">
              {briefFields.map((f) => (
                <div key={f.key}>
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                    {f.label}
                  </h2>
                  <p className="mt-1 text-sm">{f.value}</p>
                </div>
              ))}
            </div>

            <h2 className="mt-6 text-xs font-bold uppercase tracking-wider text-slate-600">
              Deliverables Checklist
            </h2>
            <ul className="mt-2 list-disc pl-5 text-sm">
              {checklist.length === 0 ? (
                <li>To be confirmed</li>
              ) : (
                checklist.map((item) => (
                  <li key={item.id}>
                    [{item.checked ? "x" : " "}] {item.text}
                  </li>
                ))
              )}
            </ul>

            <h2 className="mt-6 text-xs font-bold uppercase tracking-wider text-slate-600">
              Open Questions for Client
            </h2>
            <ol className="mt-2 list-decimal pl-5 text-sm">
              {questions
                .filter((q) => q.include)
                .map((q) => (
                  <li key={q.id}>
                    <strong>[{q.priority}]</strong> {q.question}
                  </li>
                ))}
            </ol>
          </section>
        </>
      )}
    </div>
  );
}
