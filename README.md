# BriefReady

**Zero-hallucination project brief auditor for freelancers and small teams.**

Paste messy client project requests (from WhatsApp, Slack, or email) into BriefReady and get a structured, editable project brief—without ever inventing missing pages, features, deadlines, tech stacks, budgets, or responsibilities.

---

## Problem & Solution

Freelancers often lose hours and margin to **scope creep** caused by vague client messages like:
> *"Hey, can you build a modern website quickly for our new bakery? Keep it simple and clean, we want to launch ASAP."*

Standard LLM summarizers frequently *hallucinate* missing details ("we'll build a 5-page responsive site with a contact form in 2 weeks"). **BriefReady** solves this with a strict **Non-Invention Rule**:
- Every `Confirmed` or `Unclear` item must cite an **exact verbatim substring** from the original message.
- Every missing or unsettled decision is labeled `Missing` and rendered as **`To be confirmed`**.
- The **Deliverables Checklist** is auto-populated strictly from verified `Confirmed` deliverables.

---

## Key Features & Named Improvements

1. **Split-Screen Verification Workspace:** Original client text stays pinned on the left with interactive green (`Confirmed`) and amber (`Unclear / Vague`) highlights; clicking any audit card jumps to the exact source quote.
2. **6-Dimension Audit + Scope Clarity Score (0–100%):** Audits **Deliverables, Features, Constraints, Dates/Timeline, Responsibilities & Content, and Definition of Done**, and computes a deterministic **Scope Clarity Score** (`High Risk`, `Needs Clarification`, or `Ready to Scope`).
3. **In-Workspace Client Follow-Up Reply Merger:** Paste a client's reply directly in the left pane (`Add Client Reply`) to re-verify newly confirmed details while preserving manual brief edits.
4. **Custom Red-Flag Watchlist + Vague-Term Scanner:** Built-in 14-term lexicon (`modern`, `simple`, `quickly`, `ASAP`, `clean`, `user-friendly`, `fast`, `cheap`, `nice`, `professional`, `soon`, `basic`, `responsive`, `scalable`) plus user-defined custom red-flag words saved in `localStorage`.
5. **1-Click Exports & Print/Save PDF:** Copy Full Brief (Markdown), Plain Text, prioritized Client Questions message, or export cleanly via **Print / Save PDF**.
6. **Offline Fallback Mode:** Runs deterministically via `src/lib/fallbackAnalyzer.ts` if `GEMINI_API_KEY` is missing or rate-limited, clearly badging the UI.

---

## Architecture

```mermaid
flowchart LR
  A["Client Message + Custom Watchlist"] --> B["POST /api/analyze"]
  B --> C{"GEMINI_API_KEY set?"}
  C -- "Yes" --> D["Gemini 2.5 Flash (JSON Schema Structured Output)"]
  C -- "No / Error" --> E["Deterministic Fallback Analyzer"]
  D --> F["verifier.ts (Post-Processing Layer)"]
  E --> F
  F --> G["1. Exact Quote Verifier (offsets / downgrade hallucinations)"]
  F --> H["2. Vague-Term Cross-Checker (lexicon + custom watchlist)"]
  F --> I["3. Non-Invention Enforcer ('To be confirmed' + Clarity Score)"]
  G & H & I --> J["Split-Screen Workspace (localStorage only)"]
```

### Why a Deterministic Verification Layer?
Prompting alone cannot guarantee zero hallucination. `src/lib/verifier.ts` sits directly on top of Gemini's structured JSON output and mathematically enforces:
1. **Exact Quote Verification:** Checks every cited quote as a case-insensitive substring inside the original input and computes exact `startIndex` / `endIndex` offsets for interactive UI highlighting. Hallucinated quotes are downgraded to `Unclear` with `quoteVerified: false`.
2. **Vague-Term Cross-Checking:** Runs regex word-boundary checks against `src/lib/vagueTerms.ts` plus user-defined custom watchlist terms.
3. **Non-Invention Enforcement:** Forces any draft brief field without a verified `Confirmed` item to `"To be confirmed"` and strips unconfirmed items from the deliverables checklist.

---

## Setup & Local Development

### Prerequisites
- Node.js 18+ (tested with Node 22)
- npm

### Installation
```bash
git clone https://github.com/decode4rahul/briefready.git
cd briefready
npm install
```

### Environment Configuration
Copy `.env.example` to `.env.local` and optionally add your Gemini API key:
```bash
cp .env.example .env.local
```
```env
GEMINI_API_KEY=your_key_here
```
> If `GEMINI_API_KEY` is omitted or rate-limited, BriefReady automatically runs in **Fallback Mode** using the deterministic rule-based analyzer (`src/lib/fallbackAnalyzer.ts`) and clearly badges the UI.

### Commands
```bash
npm run dev     # Start local dev server (http://localhost:3000)
npm test        # Run Vitest unit tests (7 tests in src/lib/__tests__/verifier.test.ts)
npm run build   # Create production build and type-check
```

---

## Submission Documentation & Disclosures

- **Full Round 1 / 2 / 3 Submission Pack:** See [docs/SUBMISSION_GUIDE.md](docs/SUBMISSION_GUIDE.md).
- **Boilerplate & Template Disclosure:** Scaffolded from the standard `create-next-app` Next.js 15 TypeScript + Tailwind CSS starter template.
- **Libraries, APIs & AI Tools Used:**
  - **Next.js 15** (App Router, React 19, TypeScript)
  - **Tailwind CSS** & **Lucide React** icons
  - **Google Gemini 2.5 Flash API** (`@google/genai` SDK with JSON Schema Structured Outputs)
  - **Vitest** for unit testing the deterministic verification layer
  - **AI-assisted development via Antigravity**
- **Privacy & Security:** BriefReady is completely stateless on the server. Client requests are delimited in `<client_request>` tags to mitigate prompt injection, bounded to 5,000 characters, and stored exclusively in browser `localStorage` (clearable anytime via **Clear Session**).

---

## Known Limitations & Roadmap

- **Current limitations:**
  - Single-thread text paste (no email/Slack file attachment ingestion yet).
  - Fallback Mode uses heuristic regex matching and is less nuanced than Gemini 2.5 Flash on complex, multi-paragraph briefs.
  - PDF export uses browser Print-to-PDF (`@media print`) rather than a server-side PDF generator.
- **Future roadmap:**
  - Multi-speaker thread parser & stakeholder attribution.
  - Direct Notion / Linear brief export templates.
  - Client-facing read-only confirmation link to approve `"To be confirmed"` fields.
