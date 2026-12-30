import {
  AUDIT_DIMENSIONS,
  AnalysisMode,
  AnalysisResult,
  AuditDimension,
  AuditItem,
  BriefField,
  ChecklistItem,
  ClientQuestion,
  RawAnalysisPayload,
  UNRESOLVED_LABEL,
  VagueTermHit,
} from "@/types/brief";
import { VAGUE_TERMS_LEXICON } from "@/lib/vagueTerms";

/**
 * Finds a case-insensitive exact substring match of `quote` inside `source`.
 * Returns exact character offsets or null if not found.
 */
export function findExactQuoteOffsets(
  source: string,
  quote: string
): { startIndex: number; endIndex: number; matchedText: string } | null {
  const trimmed = quote.trim();
  if (!trimmed) return null;

  const lowerSource = source.toLowerCase();
  const lowerQuote = trimmed.toLowerCase();
  const idx = lowerSource.indexOf(lowerQuote);

  if (idx === -1) return null;

  return {
    startIndex: idx,
    endIndex: idx + trimmed.length,
    matchedText: source.slice(idx, idx + trimmed.length),
  };
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Deterministically scans the raw pasted text for vague buzzwords
 * using word-boundary regex checks so none are missed even if the LLM overlooks them.
 */
export function detectVagueTerms(
  rawRequest: string,
  customTerms: string[] = []
): VagueTermHit[] {
  const hits: VagueTermHit[] = [];

  for (const entry of VAGUE_TERMS_LEXICON) {
    const regex = new RegExp(entry.pattern, "gi");
    let match: RegExpExecArray | null;

    while ((match = regex.exec(rawRequest)) !== null) {
      hits.push({
        id: `vague-${entry.term.toLowerCase()}-${match.index}`,
        term: entry.term,
        matchedText: match[0],
        startIndex: match.index,
        endIndex: match.index + match[0].length,
        explanation: entry.explanation,
        clarifyingPrompt: entry.clarifyingPrompt,
      });
    }
  }

  const builtinLower = new Set(
    VAGUE_TERMS_LEXICON.map((e) => e.term.toLowerCase())
  );

  for (const rawCustom of customTerms) {
    const term = rawCustom.trim();
    if (!term || builtinLower.has(term.toLowerCase())) continue;
    builtinLower.add(term.toLowerCase());

    const regex = new RegExp(`\\b${escapeRegExp(term)}\\b`, "gi");
    let match: RegExpExecArray | null;
    while ((match = regex.exec(rawRequest)) !== null) {
      hits.push({
        id: `vague-custom-${term.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${match.index}`,
        term,
        matchedText: match[0],
        startIndex: match.index,
        endIndex: match.index + match[0].length,
        explanation: `"${term}" is flagged by your custom red-flag watchlist as a scope risk.`,
        clarifyingPrompt: `Could you clarify what "${term}" specifically requires in terms of scope or deliverables?`,
      });
    }
  }

  return hits.sort((a, b) => a.startIndex - b.startIndex);
}

const DIMENSION_TO_BRIEF_KEY: Record<AuditDimension, BriefField["key"]> = {
  Deliverables: "deliverables",
  Features: "features",
  Constraints: "constraints",
  "Dates/Timeline": "timeline",
  "Responsibilities & Content": "responsibilities",
  "Definition of Done": "definitionOfDone",
};

const BRIEF_FIELD_LABELS: Record<BriefField["key"], string> = {
  projectGoal: "Project Goal",
  deliverables: "Deliverables",
  features: "Features",
  timeline: "Timeline / Dates",
  constraints: "Constraints",
  responsibilities: "Responsibilities & Content",
  definitionOfDone: "Definition of Done",
};

export function computeClarityScore(
  confirmedDimensionsCount: number,
  unclearCount: number,
  vagueTermsCount: number
): { clarityScore: number; clarityLabel: "High Risk" | "Needs Clarification" | "Ready to Scope" } {
  // Up to 100 points across 6 dimensions (~16.67 per confirmed dimension),
  // minus penalties for unclear claims and unclarified vague buzzwords.
  const baseScore = (confirmedDimensionsCount / AUDIT_DIMENSIONS.length) * 100;
  const penalty = unclearCount * 6 + Math.min(vagueTermsCount, 5) * 4;
  const clarityScore = Math.max(0, Math.min(100, Math.round(baseScore - penalty)));

  const clarityLabel =
    clarityScore >= 70
      ? "Ready to Scope"
      : clarityScore >= 35
        ? "Needs Clarification"
        : "High Risk";

  return { clarityScore, clarityLabel };
}

/**
 * Deterministic Post-Processing & Verification Layer.
 *
 * 1. Exact Quote Verifier: verifies every Confirmed / Unclear quote exists verbatim
 *    (case-insensitive) in rawRequest and computes startIndex / endIndex offsets.
 *    Hallucinated quotes are downgraded to Unclear with quoteVerified: false.
 * 2. Vague-Term Cross-Checker: runs regex word-boundary checks against VAGUE_TERMS_LEXICON + customTerms.
 * 3. Non-Invention Enforcer: forces any brief field without a verified Confirmed item
 *    to "To be confirmed", and strips unconfirmed items from the deliverables checklist.
 */
export function verifyAndNormalizeAnalysis(
  rawRequest: string,
  payload: RawAnalysisPayload,
  mode: AnalysisMode,
  fallbackReason?: string,
  customTerms: string[] = []
): AnalysisResult {
  let hallucinationsCaught = 0;

  // 1. Exact Quote Verification
  const verifiedItems: AuditItem[] = (payload.auditItems ?? []).map(
    (item, idx) => {
      const id = item.id || `audit-${idx + 1}`;
      const rawQuote = typeof item.quote === "string" ? item.quote.trim() : "";

      if (item.status === "Missing") {
        return {
          id,
          dimension: item.dimension,
          status: "Missing",
          summary: item.summary,
          quote: null,
          quoteVerified: true,
          startIndex: null,
          endIndex: null,
          riskExplanation:
            item.riskExplanation ||
            `No information provided for ${item.dimension}. Leave as "${UNRESOLVED_LABEL}" until confirmed.`,
        };
      }

      // Confirmed or Unclear items MUST cite an exact verbatim substring
      if (!rawQuote) {
        hallucinationsCaught += 1;
        return {
          id,
          dimension: item.dimension,
          status: "Unclear",
          summary: item.summary,
          quote: null,
          quoteVerified: false,
          startIndex: null,
          endIndex: null,
          riskExplanation:
            item.riskExplanation ||
            "No exact source quote was cited for this item.",
          verificationWarning:
            "Downgraded: missing exact verbatim quote from client request.",
        };
      }

      const offsets = findExactQuoteOffsets(rawRequest, rawQuote);
      if (!offsets) {
        hallucinationsCaught += 1;
        return {
          id,
          dimension: item.dimension,
          status: "Unclear",
          summary: item.summary,
          quote: rawQuote,
          quoteVerified: false,
          startIndex: null,
          endIndex: null,
          riskExplanation:
            item.riskExplanation ||
            "Verify this claim directly with the client before committing.",
          verificationWarning:
            "Flagged: cited quote was not found verbatim in the original request.",
        };
      }

      return {
        id,
        dimension: item.dimension,
        status: item.status,
        summary: item.summary,
        quote: offsets.matchedText,
        quoteVerified: true,
        startIndex: offsets.startIndex,
        endIndex: offsets.endIndex,
        riskExplanation: item.riskExplanation || "",
      };
    }
  );

  // Ensure all 6 dimensions are represented in the audit
  const presentDimensions = new Set(verifiedItems.map((i) => i.dimension));
  for (const dim of AUDIT_DIMENSIONS) {
    if (!presentDimensions.has(dim)) {
      verifiedItems.push({
        id: `missing-${dim.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
        dimension: dim,
        status: "Missing",
        summary: `${dim} not specified in the client request.`,
        quote: null,
        quoteVerified: true,
        startIndex: null,
        endIndex: null,
        riskExplanation: `Because ${dim.toLowerCase()} was not mentioned, treat it as "${UNRESOLVED_LABEL}" to avoid unagreed assumptions.`,
      });
    }
  }

  // 2. Vague-Term Cross-Checker
  const vagueTerms = detectVagueTerms(rawRequest, customTerms);

  // 3. Non-Invention Enforcer for Draft Brief
  const verifiedConfirmedByDimension = new Map<AuditDimension, AuditItem[]>();
  for (const item of verifiedItems) {
    if (item.status === "Confirmed" && item.quoteVerified) {
      const list = verifiedConfirmedByDimension.get(item.dimension) ?? [];
      list.push(item);
      verifiedConfirmedByDimension.set(item.dimension, list);
    }
  }

  const allConfirmed = verifiedItems.filter(
    (i) => i.status === "Confirmed" && i.quoteVerified
  );
  const rawGoal = payload.draftBrief?.projectGoal?.trim() || "";
  const goalResolved = allConfirmed.length > 0 && rawGoal.length > 0;

  const briefFields: BriefField[] = [
    {
      key: "projectGoal",
      label: BRIEF_FIELD_LABELS.projectGoal,
      value: goalResolved ? rawGoal : UNRESOLVED_LABEL,
      resolved: goalResolved,
      sourceItemIds: allConfirmed.slice(0, 2).map((i) => i.id),
    },
  ];

  for (const dim of AUDIT_DIMENSIONS) {
    const key = DIMENSION_TO_BRIEF_KEY[dim];
    const confirmedForDim = verifiedConfirmedByDimension.get(dim) ?? [];
    const candidateValue = payload.draftBrief?.[key]?.trim() || "";

    if (confirmedForDim.length > 0) {
      briefFields.push({
        key,
        label: BRIEF_FIELD_LABELS[key],
        value:
          candidateValue && candidateValue.toLowerCase() !== "to be confirmed"
            ? candidateValue
            : confirmedForDim.map((i) => i.summary).join("; "),
        resolved: true,
        sourceItemIds: confirmedForDim.map((i) => i.id),
      });
    } else {
      briefFields.push({
        key,
        label: BRIEF_FIELD_LABELS[key],
        value: UNRESOLVED_LABEL,
        resolved: false,
        sourceItemIds: [],
      });
    }
  }

  // Deliverables checklist: ONLY allow items backed by verified Confirmed items
  const verifiedConfirmedIds = new Set(allConfirmed.map((i) => i.id));
  const verifiedDeliverableItems =
    verifiedConfirmedByDimension.get("Deliverables") ?? [];

  let checklist: ChecklistItem[] = [];
  if (payload.deliverablesChecklist && payload.deliverablesChecklist.length > 0) {
    for (const [idx, cItem] of payload.deliverablesChecklist.entries()) {
      const hasValidSource =
        (cItem.sourceItemId && verifiedConfirmedIds.has(cItem.sourceItemId)) ||
        verifiedDeliverableItems.some((d) =>
          cItem.text.toLowerCase().includes(d.summary.toLowerCase().slice(0, 12))
        );

      if (hasValidSource && verifiedDeliverableItems.length > 0) {
        checklist.push({
          id: cItem.id || `check-${idx + 1}`,
          text: cItem.text.trim(),
          checked: false,
          sourceItemId: cItem.sourceItemId || verifiedDeliverableItems[0]?.id,
          origin: "confirmed",
        });
      }
    }
  }

  // Fallback: populate directly from verified Confirmed Deliverables if empty
  if (checklist.length === 0 && verifiedDeliverableItems.length > 0) {
    checklist = verifiedDeliverableItems.map((item, idx) => ({
      id: `check-confirmed-${idx + 1}`,
      text: item.summary,
      checked: false,
      sourceItemId: item.id,
      origin: "confirmed",
    }));
  }

  // Client Questions: preserve provided ones and append questions for missing dims / unique vague terms
  const clientQuestions: ClientQuestion[] = (
    payload.clientQuestions ?? []
  ).map((q, idx) => ({
    id: q.id || `q-${idx + 1}`,
    priority: q.priority,
    dimension: q.dimension,
    question: q.question.trim(),
    reason: q.reason?.trim() || "Clarifies an unsettled detail from the request.",
    include: true,
  }));

  const coveredDimensions = new Set(clientQuestions.map((q) => q.dimension));
  for (const item of verifiedItems) {
    if (item.status === "Missing" && !coveredDimensions.has(item.dimension)) {
      clientQuestions.push({
        id: `q-missing-${item.dimension.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
        priority:
          item.dimension === "Deliverables" ||
          item.dimension === "Dates/Timeline"
            ? "High"
            : item.dimension === "Constraints" ||
                item.dimension === "Responsibilities & Content"
              ? "Medium"
              : "Low",
        dimension: item.dimension,
        question: defaultQuestionForDimension(item.dimension),
        reason: `${item.dimension} was not specified in the request.`,
        include: true,
      });
      coveredDimensions.add(item.dimension);
    }
  }

  // Add at most 2 concise vague-term clarifying prompts if not already covered
  const seenVague = new Set<string>();
  const existingQText = clientQuestions.map((q) => q.question.toLowerCase()).join(" ");
  for (const hit of vagueTerms) {
    if (seenVague.has(hit.term.toLowerCase())) continue;
    seenVague.add(hit.term.toLowerCase());
    if (
      seenVague.size <= 2 &&
      !existingQText.includes(`"${hit.term.toLowerCase()}"`)
    ) {
      clientQuestions.push({
        id: `q-vague-${hit.term.toLowerCase()}`,
        priority: "Medium",
        dimension: "Vague Term",
        question: hit.clarifyingPrompt,
        reason: `Term "${hit.matchedText}" is subjective and can cause scope creep.`,
        include: true,
      });
    }
  }

  const priorityRank: Record<ClientQuestion["priority"], number> = {
    High: 0,
    Medium: 1,
    Low: 2,
  };
  clientQuestions.sort((a, b) => priorityRank[a.priority] - priorityRank[b.priority]);

  const confirmedCount = verifiedItems.filter(
    (i) => i.status === "Confirmed"
  ).length;
  const unclearCount = verifiedItems.filter(
    (i) => i.status === "Unclear"
  ).length;
  const missingCount = verifiedItems.filter(
    (i) => i.status === "Missing"
  ).length;
  const { clarityScore, clarityLabel } = computeClarityScore(
    verifiedConfirmedByDimension.size,
    unclearCount,
    vagueTerms.length
  );

  return {
    mode,
    fallbackReason,
    rawRequest,
    analyzedAt: new Date().toISOString(),
    auditItems: verifiedItems,
    vagueTerms,
    briefFields,
    checklist,
    clientQuestions,
    stats: {
      confirmed: confirmedCount,
      unclear: unclearCount,
      missing: missingCount,
      vagueTerms: vagueTerms.length,
      hallucinationsCaught,
      clarityScore,
      clarityLabel,
    },
  };
}

function defaultQuestionForDimension(dimension: AuditDimension): string {
  switch (dimension) {
    case "Deliverables":
      return "What exact pages, screens, or files should be included in the final handoff?";
    case "Features":
      return "Which specific features are must-haves for launch versus later phases?";
    case "Constraints":
      return "Do you have any budget range, tech stack preference, or platform constraints?";
    case "Dates/Timeline":
      return "What is your target launch date or key milestone schedule?";
    case "Responsibilities & Content":
      return "Who will provide the final copy, images, branding assets, and approvals?";
    case "Definition of Done":
      return "How will we agree the project is complete (e.g., review rounds, testing, launch checklist)?";
  }
}
