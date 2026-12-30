import { describe, expect, it } from "vitest";
import {
  computeClarityScore,
  detectVagueTerms,
  findExactQuoteOffsets,
  verifyAndNormalizeAnalysis,
} from "@/lib/verifier";
import { runFallbackAnalyzer } from "@/lib/fallbackAnalyzer";
import { SAMPLE_PRESETS } from "@/lib/presets";
import { UNRESOLVED_LABEL } from "@/types/brief";

describe("verifier.ts — Deterministic Verification Layer", () => {
  const sampleText =
    "Hey, can you build a modern website quickly for our new bakery? Keep it simple and clean, we want to launch ASAP.";

  it("1. validates exact substring quotes and returns accurate character offsets", () => {
    const offsets = findExactQuoteOffsets(sampleText, "modern website quickly");
    expect(offsets).not.toBeNull();
    expect(offsets!.startIndex).toBe(sampleText.indexOf("modern website quickly"));
    expect(offsets!.endIndex).toBe(
      offsets!.startIndex + "modern website quickly".length
    );
    expect(offsets!.matchedText).toBe("modern website quickly");

    // Case-insensitive match still preserves original casing
    const ci = findExactQuoteOffsets(sampleText, "launch asap");
    expect(ci).not.toBeNull();
    expect(ci!.matchedText).toBe("launch ASAP");
  });

  it("2. catches hallucinated quotes and downgrades them to Unclear with quoteVerified: false", () => {
    const result = verifyAndNormalizeAnalysis(
      sampleText,
      {
        auditItems: [
          {
            id: "hal-1",
            dimension: "Dates/Timeline",
            status: "Confirmed",
            summary: "Launch by next Friday",
            quote: "we must launch by next Friday", // NOT in sampleText
            riskExplanation: "Should be caught by verifier.",
          },
        ],
        draftBrief: {
          timeline: "Launch by next Friday",
        },
        deliverablesChecklist: [],
        clientQuestions: [],
      },
      "ai"
    );

    const item = result.auditItems.find((i) => i.id === "hal-1");
    expect(item).toBeDefined();
    expect(item!.status).toBe("Unclear");
    expect(item!.quoteVerified).toBe(false);
    expect(item!.startIndex).toBeNull();
    expect(item!.endIndex).toBeNull();
    expect(result.stats.hallucinationsCaught).toBe(1);
  });

  it("3. always flags vague terms like modern, simple, and ASAP", () => {
    const hits = detectVagueTerms(sampleText);
    const terms = hits.map((h) => h.term.toLowerCase());
    expect(terms).toContain("modern");
    expect(terms).toContain("simple");
    expect(terms).toContain("asap");
    expect(terms).toContain("quickly");
    expect(terms).toContain("clean");
  });

  it("4. forces unconfirmed brief fields to 'To be confirmed' and strips unconfirmed checklist items", () => {
    const result = verifyAndNormalizeAnalysis(
      sampleText,
      {
        auditItems: [
          {
            id: "m-1",
            dimension: "Constraints",
            status: "Missing",
            summary: "Budget not mentioned",
            quote: null,
          },
        ],
        draftBrief: {
          projectGoal: "Invented goal with no confirmed items",
          deliverables: "Invented 5-page website with contact form",
          constraints: "$5,000 budget",
          timeline: "2 weeks",
        },
        deliverablesChecklist: [
          {
            id: "invented-check",
            text: "Build contact form",
            sourceItemId: "non-existent-id",
          },
        ],
        clientQuestions: [],
      },
      "ai"
    );

    for (const field of result.briefFields) {
      expect(field.value).toBe(UNRESOLVED_LABEL);
      expect(field.resolved).toBe(false);
    }

    expect(result.checklist).toHaveLength(0);
  });

  it("5. detects custom red-flag watchlist terms safely (including regex special chars)", () => {
    const text = "We need unlimited revisions and a quick-fix (v1) ASAP.";
    const hits = detectVagueTerms(text, ["unlimited", "v1+"]);
    expect(hits.some((h) => h.term === "unlimited")).toBe(true);
    expect(hits.some((h) => h.term.toLowerCase() === "asap")).toBe(true);
  });

  it("6. computes Scope Clarity Score deterministically across risk tiers", () => {
    const highRisk = computeClarityScore(0, 2, 5);
    expect(highRisk.clarityScore).toBe(0);
    expect(highRisk.clarityLabel).toBe("High Risk");

    const needsClarification = computeClarityScore(3, 1, 1);
    expect(needsClarification.clarityScore).toBe(40);
    expect(needsClarification.clarityLabel).toBe("Needs Clarification");

    const ready = computeClarityScore(5, 0, 0);
    expect(ready.clarityScore).toBe(83);
    expect(ready.clarityLabel).toBe("Ready to Scope");
  });

  it("7. fallback analyzer enforces verified quotes across all 3 sample presets", () => {
    for (const preset of SAMPLE_PRESETS) {
      const res = runFallbackAnalyzer(preset.text);
      expect(res.mode).toBe("fallback");
      expect(res.auditItems.length).toBeGreaterThanOrEqual(6);
      for (const item of res.auditItems) {
        if (item.status !== "Missing") {
          expect(item.quoteVerified).toBe(true);
          expect(item.startIndex).not.toBeNull();
        }
      }
    }
  });
});
