# BriefReady — Complete Submission Documentation (Rounds 1, 2 & 3)

This document maps **BriefReady** directly to every requirement and judging criterion in the *BriefReady Project Brief Review* brief.

> **Important integrity note:** Bracketed fields such as `[Your Name]` or `[Tester Feedback]` must be filled in truthfully with your own real team details and testing observations before final submission.

---

## Round 1 Submission — The Plan

### 1. Problem Definition & Evidence
- **Problem:** Freelancers, agencies, and small product teams regularly receive unstructured project requests over WhatsApp, Slack, and email (e.g., *"Build a modern website quickly for our new bakery. Keep it simple and clean, launch ASAP."*). These messages routinely omit page counts, functional scope, content ownership, budget/platform constraints, target calendar dates, and completion criteria.
- **Why existing tools fail:** Generic AI chat assistants silently *fill in the blanks*—assuming 5 pages, contact forms, or arbitrary timelines—which causes expectation mismatches, unpaid revisions, and scope creep before work even starts.
- **Evidence to attach (fill in if collected):**
  - `[Insert observation / interview notes from freelancers or sample client messages]`

### 2. Target Users & Organisational Setting
- **Primary users:** Solo freelancers (web designers, full-stack developers, consultants) and small studio teams (2–10 people) handling inbound client discovery.
- **Setting:** Pre-proposal / discovery phase—right after receiving a client message and before sending a quote, contract, or project kickoff brief.

### 3. Proposed Solution, Value Proposition & Workflow
- **Value Proposition:** Zero-hallucination project brief auditing—extract only what the client actually wrote, cite exact verbatim quotes, expose vague buzzwords, and force every unstated decision to `"To be confirmed"`.
- **End-to-End Workflow:**
  1. Paste a raw client message (or load 1 of 3 built-in samples).
  2. Click **Analyze Request** (optionally with custom agency red-flag terms).
  3. Inspect the **Split-Screen Workspace**:
     - **Left Pane:** Verbatim original request with interactive green (`Confirmed`) and amber (`Unclear / Vague`) highlights, plus **Add Client Reply** to merge follow-up answers.
     - **Right Pane:** **Audit Breakdown** (Scope Clarity Score + 6 dimensions), **Editable Brief & Checklist** (`To be confirmed` badges + confirmed-only checklist), and **Client Questions** (prioritized, editable, reorderable).
  4. Export in 1 click as Markdown, Plain Text, Client Reply Message, or **Print / Save PDF**.

### 4. Technology Stack, Integrations & Data Sources
- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, Lucide React.
- **AI Extraction:** Google Gemini API (`@google/genai` SDK, `gemini-2.5-flash`) with strict JSON Schema Structured Outputs.
- **Deterministic Fallback & Verification:** Custom TypeScript post-processing engine (`src/lib/verifier.ts` and `src/lib/fallbackAnalyzer.ts`) + built-in 14-term vague-word lexicon (`src/lib/vagueTerms.ts`).
- **Integrations:** None required (zero-friction, stateless API; browser `localStorage` only).

### 5. Responsible Design (Privacy, Security, Accessibility & Human Oversight)
- **Privacy:** Stateless Next.js API route—zero server database, zero user tracking, zero server-side request persistence. Browser state lives solely in `localStorage` with a 1-click **Clear Session** button.
- **Security (Prompt Injection Defense):** Client requests are wrapped inside `<client_request>...</client_request>` delimiters and treated strictly as untrusted data (`route.ts`), bounded to 5,000 characters, and validated before rendering.
- **Human Oversight:** AI outputs never go straight to the user unverified—`verifier.ts` checks every quote as an exact substring, downgrades unverified claims, and forces every brief field to remain editable by the freelancer.
- **Accessibility:** High-contrast light editorial palette, semantic landmarks/tabs (`role="tab"`, `aria-selected`), keyboard-accessible controls, and `aria-live` status updates.

### 6. Development Plan & Role Allocation
| Milestone | Deliverable | Owner |
|---|---|---|
| M1 — Core Engine | Types, vague-term lexicon, deterministic verifier, offline fallback | Rahul Gautam (Solo Lead / Full-Stack) |
| M2 — AI & API | `POST /api/analyze` with Gemini 2.5 Flash structured schema + injection guard | Rahul Gautam (Solo Lead / Full-Stack) |
| M3 — Workspace UI | Split-screen highlighter, audit cards, editable brief/checklist, question builder | Rahul Gautam (Solo Lead / Full-Stack) |
| M4 — Hardening & 3 Improvements | Clarity score, follow-up reply merger, custom watchlist, PDF print, Vitest suite | Rahul Gautam (Solo Lead / Full-Stack) |

---

## Round 2 Submission — The Build

### Architecture & Key Technical Decisions
1. **Why Gemini + Deterministic Verifier (`verifier.ts`) instead of raw LLM output:**
   - Even with `temperature: 0.1` and JSON Schema Structured Outputs, LLMs can paraphrase quotes or infer unstated deliverables. `verifier.ts` runs `findExactQuoteOffsets()` (case-insensitive exact substring matching), downgrades missing/mismatched quotes to `Unclear` (`quoteVerified: false`), runs word-boundary regexes for vague terms, and strips any unconfirmed checklist items.
2. **Why Offline Fallback Mode (`fallbackAnalyzer.ts`):**
   - Guarantees end-to-end reliability during judging or offline demos even if `GEMINI_API_KEY` is absent or rate-limited, clearly badging **Fallback Mode** vs **AI Mode** in the header.

### APIs, AI Models, Libraries & Templates Disclosed
- **Boilerplate / Template:** Scaffolded with `create-next-app@15` (Next.js App Router + Tailwind starter).
- **Frameworks & Libraries:** `next` (15.5.x), `react` (19.x), `typescript`, `tailwindcss`, `lucide-react`, `@google/genai`, `vitest`.
- **AI Model:** `gemini-2.5-flash` via Google Gemini API.
- **AI Development Assistance:** Built with AI-assisted coding via **Antigravity**.

### The Three Named Improvements (Planned in R2 & Delivered in R3)
1. **Scope Clarity Score (0–100%)**: Deterministic risk score across the 6 audit dimensions minus unclear/vague penalties, surfacing instant Go / Clarify / High-Risk guidance.
2. **In-Workspace Client Follow-Up Reply Merger**: Lets users paste a client's reply directly in the left pane (`Add Client Reply`) and re-verify the combined thread while preserving manual edits.
3. **Custom Red-Flag Watchlist + Print / Save PDF Export**: Lets users add agency-specific trigger words (persisted in `localStorage`) and print/save a clean client-ready brief via `@media print`.

---

## Round 3 Submission — The Finish

### Testing & Reliability Evidence
- **Automated Unit Tests (`npm test`):** 7 Vitest assertions in `src/lib/__tests__/verifier.test.ts` verifying exact substring offsets, hallucination downgrades, built-in & custom vague-term detection, `"To be confirmed"` non-invention enforcement, clarity scoring, and fallback mode across all 3 presets.
- **Build & Type Verification (`npm run build`):** Verified zero TypeScript, ESLint, or Next.js production bundle errors.
- **Live User Testing Log (add real tester feedback before Round 2/3 upload):**
  - Tester 1 (`[Real Tester Name / Role]`): `[Record real feedback observed]`
  - Tester 2 (`[Real Tester Name / Role]`): `[Record real feedback observed]`

### Participant & Contribution Details
| Participant | Role | Specific Contribution |
|---|---|---|
| Rahul Gautam | Solo Builder / Full-Stack Lead | Product plan, architecture, Next.js 15 UI, deterministic verifier, Gemini 2.5 Flash integration, Vitest tests, and documentation |

### Known Limitations & Realistic Future Roadmap
- **Known Limitations:** Single-thread text input (no file/PDF attachment ingestion yet); Fallback Mode relies on heuristic pattern matching; PDF export uses browser Print-to-PDF rather than server-rendered `.pdf` files.
- **Future Roadmap:** Multi-speaker email/Slack thread parser, Notion/Linear one-click export templates, shared team vague-term libraries, and client-facing read-only confirmation links.
