"use client";

import { useState } from "react";
import { Plus, Trash2, CheckSquare, Square, AlertCircle, CheckCircle2 } from "lucide-react";
import { BriefField, ChecklistItem, UNRESOLVED_LABEL } from "@/types/brief";

interface EditableBriefPanelProps {
  briefFields: BriefField[];
  checklist: ChecklistItem[];
  onUpdateField: (key: BriefField["key"], value: string) => void;
  onToggleChecklist: (id: string) => void;
  onUpdateChecklistText: (id: string, text: string) => void;
  onAddChecklistItem: (text: string) => void;
  onDeleteChecklistItem: (id: string) => void;
}

export function EditableBriefPanel({
  briefFields,
  checklist,
  onUpdateField,
  onToggleChecklist,
  onUpdateChecklistText,
  onAddChecklistItem,
  onDeleteChecklistItem,
}: EditableBriefPanelProps) {
  const [newItemText, setNewItemText] = useState("");

  function handleAdd() {
    const trimmed = newItemText.trim();
    if (!trimmed) return;
    onAddChecklistItem(trimmed);
    setNewItemText("");
  }

  return (
    <div className="space-y-6">
      {/* Structured Brief Fields */}
      <div className="space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Editable Project Brief
          </h3>
          <p className="text-xs text-slate-600">
            Unresolved fields remain marked{" "}
            <span className="font-semibold text-amber-800">{UNRESOLVED_LABEL}</span>{" "}
            until you edit them. Changes autosave locally.
          </p>
        </div>

        <div className="space-y-3">
          {briefFields.map((field) => {
            const isUnresolved =
              !field.resolved ||
              field.value.trim().toLowerCase() === UNRESOLVED_LABEL.toLowerCase();

            return (
              <div
                key={field.key}
                className="rounded-xl border border-slate-200 bg-white p-3.5"
              >
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label
                    htmlFor={`brief-field-${field.key}`}
                    className="text-xs font-semibold uppercase tracking-wide text-slate-600"
                  >
                    {field.label}
                  </label>
                  {isUnresolved ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-900">
                      <AlertCircle className="h-3 w-3" aria-hidden="true" />
                      {UNRESOLVED_LABEL}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-900">
                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                      {field.userEdited ? "Edited by you" : "Verified"}
                    </span>
                  )}
                </div>
                <textarea
                  id={`brief-field-${field.key}`}
                  rows={2}
                  value={field.value}
                  onChange={(e) => onUpdateField(field.key, e.target.value)}
                  className={`w-full resize-y rounded-lg border px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10 ${
                    isUnresolved
                      ? "border-amber-200 bg-amber-50/40"
                      : "border-slate-200 bg-slate-50/40"
                  }`}
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* Deliverables Checklist */}
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="mb-3">
          <h3 className="text-sm font-semibold text-slate-900">
            Deliverables Checklist
          </h3>
          <p className="text-xs text-slate-600">
            Auto-populated strictly from <strong>Confirmed</strong> deliverables only. Add items manually once agreed with the client.
          </p>
        </div>

        {checklist.length === 0 ? (
          <div className="rounded-lg border border-dashed border-amber-300 bg-amber-50/60 p-4 text-center text-xs text-amber-900">
            No confirmed deliverables found yet — <strong>{UNRESOLVED_LABEL}</strong>.
            Add items below after confirming scope with the client.
          </div>
        ) : (
          <ul className="space-y-2">
            {checklist.map((item) => (
              <li
                key={item.id}
                className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-2"
              >
                <button
                  type="button"
                  onClick={() => onToggleChecklist(item.id)}
                  className="shrink-0 text-slate-600 hover:text-slate-900"
                  aria-label={item.checked ? "Mark incomplete" : "Mark complete"}
                >
                  {item.checked ? (
                    <CheckSquare className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                  ) : (
                    <Square className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
                <input
                  type="text"
                  value={item.text}
                  onChange={(e) => onUpdateChecklistText(item.id, e.target.value)}
                  className={`flex-1 bg-transparent text-sm focus:outline-none ${
                    item.checked ? "text-slate-400 line-through" : "text-slate-900"
                  }`}
                />
                <span className="hidden rounded bg-slate-200/70 px-1.5 py-0.5 text-[10px] font-medium uppercase text-slate-600 sm:inline">
                  {item.origin}
                </span>
                <button
                  type="button"
                  onClick={() => onDeleteChecklistItem(item.id)}
                  className="shrink-0 rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                  aria-label="Delete deliverable item"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-3 flex gap-2">
          <input
            type="text"
            value={newItemText}
            onChange={(e) => setNewItemText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleAdd();
              }
            }}
            placeholder="Add a confirmed deliverable..."
            className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
          />
          <button
            type="button"
            onClick={handleAdd}
            className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add
          </button>
        </div>
      </div>
    </div>
  );
}
