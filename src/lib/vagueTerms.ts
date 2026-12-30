export interface VagueTermEntry {
  term: string;
  pattern: string;
  explanation: string;
  clarifyingPrompt: string;
}

/**
 * Lexicon of common vague client terms that frequently cause scope creep
 * when left undefined in project briefs.
 */
export const VAGUE_TERMS_LEXICON: VagueTermEntry[] = [
  {
    term: "modern",
    pattern: "\\bmodern\\b",
    explanation:
      "\"Modern\" is subjective—clients may expect minimalist typography, dark mode, 3D animations, or a specific brand reference.",
    clarifyingPrompt:
      "Could you share 2–3 reference sites or apps that reflect the \"modern\" look you have in mind?",
  },
  {
    term: "simple",
    pattern: "\\bsimple\\b",
    explanation:
      "\"Simple\" can mean a single landing page or a multi-page site with custom flows disguised as minimal.",
    clarifyingPrompt:
      "What specific pages or actions should be included—and what should stay out—to keep it \"simple\"?",
  },
  {
    term: "quickly",
    pattern: "\\bquickly\\b",
    explanation:
      "\"Quickly\" sets an urgency expectation without a measurable deadline, risking unpaid rush work.",
    clarifyingPrompt:
      "Do you have a target calendar date or deadline in mind for delivery?",
  },
  {
    term: "ASAP",
    pattern: "\\basap\\b",
    explanation:
      "\"ASAP\" creates open-ended pressure because it does not specify a date, timezone, or what counts as ready to launch.",
    clarifyingPrompt:
      "What is the exact target launch date (and is anything driving it, like an event or campaign)?",
  },
  {
    term: "clean",
    pattern: "\\bclean\\b",
    explanation:
      "\"Clean\" refers to visual taste (whitespace, layout, color restraint) that varies widely between stakeholders.",
    clarifyingPrompt:
      "Are there brand guidelines or visual examples that show what \"clean\" means for your audience?",
  },
  {
    term: "user-friendly",
    pattern: "\\buser[-\\s]?friendly\\b",
    explanation:
      "\"User-friendly\" hides UX requirements such as onboarding flows, accessibility standards, or mobile ergonomics.",
    clarifyingPrompt:
      "Who are your primary users, and are there specific usability or accessibility standards (e.g. WCAG AA) required?",
  },
  {
    term: "fast",
    pattern: "\\bfast\\b",
    explanation:
      "\"Fast\" could refer to delivery speed or page-load performance (e.g., Core Web Vitals targets).",
    clarifyingPrompt:
      "By \"fast\", do you mean a shorter build timeline, specific performance metrics, or both?",
  },
  {
    term: "cheap",
    pattern: "\\bcheap\\b",
    explanation:
      "\"Cheap\" signals budget sensitivity without stating a price range, often leading to misaligned scope expectations.",
    clarifyingPrompt:
      "What budget range are you working within so we can tailor the scope appropriately?",
  },
  {
    term: "nice",
    pattern: "\\bnice\\b",
    explanation:
      "\"Nice\" is too subjective to accept or reject a design deliverable against.",
    clarifyingPrompt:
      "What concrete visual or functional qualities would make the result feel right to you?",
  },
  {
    term: "professional",
    pattern: "\\bprofessional\\b",
    explanation:
      "\"Professional\" varies by industry—corporate finance, boutique bakery, and SaaS all look very different.",
    clarifyingPrompt:
      "What tone and visual style fit your brand best (e.g., warm & approachable vs. corporate & formal)?",
  },
  {
    term: "soon",
    pattern: "\\bsoon\\b",
    explanation:
      "\"Soon\" is not a schedulable milestone and cannot anchor sprint planning or review deadlines.",
    clarifyingPrompt:
      "What specific date or week are you aiming to go live?",
  },
  {
    term: "basic",
    pattern: "\\bbasic\\b",
    explanation:
      "\"Basic\" is often used to downplay features that still require authentication, edge cases, or QA.",
    clarifyingPrompt:
      "Can you list the exact must-have features for v1 versus nice-to-haves for later?",
  },
  {
    term: "responsive",
    pattern: "\\bresponsive\\b",
    explanation:
      "\"Responsive\" should specify target devices, breakpoints, and whether mobile requires unique layouts.",
    clarifyingPrompt:
      "Which devices and browsers must be prioritized for responsive testing (e.g., iOS Safari, Android Chrome, desktop)?",
  },
  {
    term: "scalable",
    pattern: "\\bscalable\\b",
    explanation:
      "\"Scalable\" can dramatically change architecture costs (100 users vs. 1M concurrent users).",
    clarifyingPrompt:
      "What expected traffic, user count, or data volume should we design for over the next 12 months?",
  },
];
