export type AuditDimension =
  | "Deliverables"
  | "Features"
  | "Constraints"
  | "Dates/Timeline"
  | "Responsibilities & Content"
  | "Definition of Done";

export type AuditStatus = "Confirmed" | "Unclear" | "Missing";

export type QuestionPriority = "High" | "Medium" | "Low";

export type AnalysisMode = "ai" | "fallback";

export interface AuditItem {
  id: string;
  dimension: AuditDimension;
  status: AuditStatus;
  summary: string;
  quote: string | null;
  quoteVerified: boolean;
  startIndex: number | null;
  endIndex: number | null;
  riskExplanation: string;
  /** Set by verifier if an LLM quote failed exact substring verification */
  verificationWarning?: string;
}

export interface VagueTermHit {
  id: string;
  term: string;
  matchedText: string;
  startIndex: number;
  endIndex: number;
  explanation: string;
  clarifyingPrompt: string;
}

export interface BriefField {
  key:
    | "projectGoal"
    | "deliverables"
    | "features"
    | "timeline"
    | "constraints"
    | "responsibilities"
    | "definitionOfDone";
  label: string;
  value: string;
  resolved: boolean;
  userEdited?: boolean;
  sourceItemIds: string[];
}

export interface ChecklistItem {
  id: string;
  text: string;
  checked: boolean;
  sourceItemId?: string;
  origin: "confirmed" | "user";
}

export interface ClientQuestion {
  id: string;
  priority: QuestionPriority;
  dimension: AuditDimension | "Vague Term";
  question: string;
  reason: string;
  include: boolean;
}

export interface RawAnalysisPayload {
  projectGoal?: string | null;
  auditItems: Array<{
    id?: string;
    dimension: AuditDimension;
    status: AuditStatus;
    summary: string;
    quote?: string | null;
    riskExplanation?: string;
  }>;
  draftBrief: {
    projectGoal?: string | null;
    deliverables?: string | null;
    features?: string | null;
    timeline?: string | null;
    constraints?: string | null;
    responsibilities?: string | null;
    definitionOfDone?: string | null;
  };
  deliverablesChecklist?: Array<{
    id?: string;
    text: string;
    sourceItemId?: string;
  }>;
  clientQuestions?: Array<{
    id?: string;
    priority: QuestionPriority;
    dimension: AuditDimension | "Vague Term";
    question: string;
    reason?: string;
  }>;
}

export interface AnalysisResult {
  mode: AnalysisMode;
  fallbackReason?: string;
  rawRequest: string;
  analyzedAt: string;
  auditItems: AuditItem[];
  vagueTerms: VagueTermHit[];
  briefFields: BriefField[];
  checklist: ChecklistItem[];
  clientQuestions: ClientQuestion[];
  stats: {
    confirmed: number;
    unclear: number;
    missing: number;
    vagueTerms: number;
    hallucinationsCaught: number;
    clarityScore: number;
    clarityLabel: "High Risk" | "Needs Clarification" | "Ready to Scope";
  };
}

export interface SamplePreset {
  id: string;
  title: string;
  subtitle: string;
  channel: "WhatsApp" | "Email" | "Slack";
  text: string;
}

export const AUDIT_DIMENSIONS: AuditDimension[] = [
  "Deliverables",
  "Features",
  "Constraints",
  "Dates/Timeline",
  "Responsibilities & Content",
  "Definition of Done",
];

export const MAX_REQUEST_LENGTH = 5000;
export const UNRESOLVED_LABEL = "To be confirmed";
