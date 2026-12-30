import {
  AnalysisResult,
  RawAnalysisPayload,
} from "@/types/brief";
import { detectVagueTerms, verifyAndNormalizeAnalysis } from "@/lib/verifier";

function extractSnippet(text: string, regex: RegExp): string | null {
  const match = text.match(regex);
  return match ? match[0].trim() : null;
}

/**
 * Deterministic rule-based fallback analyzer used when GEMINI_API_KEY
 * is not configured or the Gemini API is temporarily unavailable.
 * Strictly cites verbatim phrases and marks missing items as Missing.
 */
export function runFallbackAnalyzer(
  rawRequest: string,
  fallbackReason = "Running in offline deterministic mode (no Gemini API key configured).",
  customTerms: string[] = []
): AnalysisResult {
  const auditItems: RawAnalysisPayload["auditItems"] = [];
  const vagueHits = detectVagueTerms(rawRequest, customTerms);

  // Deliverables
  const deliverableMatch = extractSnippet(
    rawRequest,
    /\b(?:\d+\s+pages?|new\s+website|website|redesign|landing\s+page|web\s+app|mobile\s+app|store|dashboard)\b(?:\([^)]*\)|[^.,;\n])*/i
  );
  if (deliverableMatch) {
    const isVague = vagueHits.some((v) =>
      deliverableMatch.toLowerCase().includes(v.term.toLowerCase())
    );
    auditItems.push({
      id: "fb-deliv-1",
      dimension: "Deliverables",
      status: isVague ? "Unclear" : "Confirmed",
      summary: isVague
        ? `Deliverable mentioned with vague scope: "${deliverableMatch}"`
        : `Requested deliverable: ${deliverableMatch}`,
      quote: deliverableMatch,
      riskExplanation: isVague
        ? "Contains subjective wording that needs concrete page/screen counts."
        : "Directly stated in the client request.",
    });
  } else {
    auditItems.push({
      id: "fb-deliv-missing",
      dimension: "Deliverables",
      status: "Missing",
      summary: "Exact deliverables (pages, screens, or assets) are not specified.",
      quote: null,
      riskExplanation: "Without named deliverables, scope boundaries cannot be enforced.",
    });
  }

  // Features
  const featureMatch = extractSnippet(
    rawRequest,
    /\b(?:login|authentication|payments?|checkout|stripe|dashboard|contact\s+form|booking|menu|blog|search|analytics|notifications?)\b[^.,;\n]*/i
  );
  if (featureMatch) {
    auditItems.push({
      id: "fb-feat-1",
      dimension: "Features",
      status: "Confirmed",
      summary: `Feature mentioned: ${featureMatch}`,
      quote: featureMatch,
      riskExplanation:
        "Mentioned in request, though detailed behavior and edge cases should be confirmed.",
    });
  } else {
    auditItems.push({
      id: "fb-feat-missing",
      dimension: "Features",
      status: "Missing",
      summary: "Specific functional features are not listed.",
      quote: null,
      riskExplanation: "Leaving features undefined creates room for unexpected additions.",
    });
  }

  // Dates/Timeline
  const explicitDateMatch = extractSnippet(
    rawRequest,
    /\b(?:by\s+)?(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+\d{1,2}(?:st|nd|rd|th)?(?:,?\s*\d{4})?\b|\b\d{4}-\d{2}-\d{2}\b|\b\d{1,2}\/\d{1,2}\/\d{2,4}\b/i
  );
  const vagueTimeMatch = extractSnippet(
    rawRequest,
    /\b(?:asap|quickly|soon|right\s+away|next\s+week)\b/i
  );

  if (explicitDateMatch) {
    auditItems.push({
      id: "fb-date-1",
      dimension: "Dates/Timeline",
      status: "Confirmed",
      summary: `Target date mentioned: ${explicitDateMatch}`,
      quote: explicitDateMatch,
      riskExplanation: "Calendar date is stated; confirm whether it is a hard launch deadline.",
    });
  } else if (vagueTimeMatch) {
    auditItems.push({
      id: "fb-date-unclear",
      dimension: "Dates/Timeline",
      status: "Unclear",
      summary: `Urgency mentioned without a concrete date: "${vagueTimeMatch}"`,
      quote: vagueTimeMatch,
      riskExplanation: "Subjective urgency does not establish a schedulable deadline.",
    });
  } else {
    auditItems.push({
      id: "fb-date-missing",
      dimension: "Dates/Timeline",
      status: "Missing",
      summary: "No deadline, launch date, or timeline provided.",
      quote: null,
      riskExplanation: "Cannot plan sprints or rush fees without a target date.",
    });
  }

  // Constraints (budget, tech stack, platform)
  const uncertainConstraintMatch = extractSnippet(
    rawRequest,
    /\b(?:not\s+sure\s+about[^.,;\n]*\bbudget\b[^.,;\n]*|no\s+rush\s+on\s+picking\s+the\s+stack[^.,;\n]*)\b/i
  );
  const constraintMatch = extractSnippet(
    rawRequest,
    /(?:\$[\d,]+(?:\.\d{2})?|\b(?:budget\s*(?:is|of|:)\s*\$?[\d,]+|wordpress|webflow|shopify|next\.?js|react|mobile[- ]only|ios|android)\b)/i
  );
  if (uncertainConstraintMatch) {
    auditItems.push({
      id: "fb-const-unclear",
      dimension: "Constraints",
      status: "Unclear",
      summary: `Unsettled constraint mentioned: "${uncertainConstraintMatch}"`,
      quote: uncertainConstraintMatch,
      riskExplanation: "Budget or tech stack is explicitly undecided; confirm before quoting.",
    });
  } else if (constraintMatch) {
    auditItems.push({
      id: "fb-const-1",
      dimension: "Constraints",
      status: "Confirmed",
      summary: `Constraint noted: ${constraintMatch}`,
      quote: constraintMatch,
      riskExplanation: "Confirm if this is a strict requirement or preference.",
    });
  } else {
    auditItems.push({
      id: "fb-const-missing",
      dimension: "Constraints",
      status: "Missing",
      summary: "Budget, tech stack, and technical constraints are not stated.",
      quote: null,
      riskExplanation: "Unstated budget or stack expectations frequently derail proposals.",
    });
  }

  // Responsibilities & Content
  const respMatch = extractSnippet(
    rawRequest,
    /\b(?:we'?ll\s+provide|i\s+will\s+send|our\s+team\s+has|copywriting|photos|images|logo|brand\s+assets)\b[^.,;\n]*/i
  );
  if (respMatch) {
    auditItems.push({
      id: "fb-resp-1",
      dimension: "Responsibilities & Content",
      status: "Unclear",
      summary: `Content/responsibility reference: "${respMatch}"`,
      quote: respMatch,
      riskExplanation: "Confirm exact owner and delivery date for these assets.",
    });
  } else {
    auditItems.push({
      id: "fb-resp-missing",
      dimension: "Responsibilities & Content",
      status: "Missing",
      summary: "Content ownership (copy, images, approvals) is not assigned.",
      quote: null,
      riskExplanation: "Projects stall when neither side owns copy, photos, or sign-off.",
    });
  }

  // Definition of Done
  const dodMatch = extractSnippet(
    rawRequest,
    /\b(?:acceptance\s+criteria|sign[- ]off|revision\s+rounds?|qa|testing|live\s+on\s+domain|definition\s+of\s+done)\b[^.,;\n]*/i
  );
  if (dodMatch) {
    auditItems.push({
      id: "fb-dod-1",
      dimension: "Definition of Done",
      status: "Confirmed",
      summary: `Completion condition noted: ${dodMatch}`,
      quote: dodMatch,
      riskExplanation: "Directly stated completion criterion.",
    });
  } else {
    auditItems.push({
      id: "fb-dod-missing",
      dimension: "Definition of Done",
      status: "Missing",
      summary: "No acceptance criteria, revision limits, or sign-off rules provided.",
      quote: null,
      riskExplanation: "Undefined completion criteria can cause endless revision cycles.",
    });
  }

  const confirmedDeliv = auditItems.filter(
    (i) => i.dimension === "Deliverables" && i.status === "Confirmed"
  );

  const payload: RawAnalysisPayload = {
    auditItems,
    draftBrief: {
      projectGoal: deliverableMatch
        ? `Client request referencing: ${deliverableMatch}`
        : null,
      deliverables: confirmedDeliv.map((i) => i.summary).join("; ") || null,
      features:
        auditItems
          .filter((i) => i.dimension === "Features" && i.status === "Confirmed")
          .map((i) => i.summary)
          .join("; ") || null,
      timeline:
        auditItems
          .filter(
            (i) => i.dimension === "Dates/Timeline" && i.status === "Confirmed"
          )
          .map((i) => i.summary)
          .join("; ") || null,
      constraints:
        auditItems
          .filter(
            (i) => i.dimension === "Constraints" && i.status === "Confirmed"
          )
          .map((i) => i.summary)
          .join("; ") || null,
      responsibilities: null,
      definitionOfDone:
        auditItems
          .filter(
            (i) =>
              i.dimension === "Definition of Done" && i.status === "Confirmed"
          )
          .map((i) => i.summary)
          .join("; ") || null,
    },
    deliverablesChecklist: confirmedDeliv.map((item) => ({
      id: `fb-check-${item.id}`,
      text: item.summary,
      sourceItemId: item.id,
    })),
    clientQuestions: [],
  };

  return verifyAndNormalizeAnalysis(
    rawRequest,
    payload,
    "fallback",
    fallbackReason,
    customTerms
  );
}
