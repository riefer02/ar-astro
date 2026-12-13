import { describe, expect, it } from "vitest";
import {
  absolute,
  absolutiseLinks,
  estimateTokens,
  isoDate,
  markdownDocument,
  markdownResponse,
  truncate,
} from "./agent-text";

const ORIGIN = "https://andrewriefenstahl.com";

describe("estimateTokens", () => {
  it("returns zero for empty and whitespace-only text", () => {
    expect(estimateTokens("")).toBe(0);
    expect(estimateTokens("   \n\t  ")).toBe(0);
  });

  it("rounds up at four characters per token", () => {
    expect(estimateTokens("abcd")).toBe(1);
    expect(estimateTokens("abcde")).toBe(2);
    expect(estimateTokens("a".repeat(400))).toBe(100);
  });

  it("collapses runs of whitespace before measuring", () => {
    expect(estimateTokens("a  b\n\nc")).toBe(estimateTokens("a b c"));
    expect(estimateTokens("  padded  ")).toBe(estimateTokens("padded"));
  });
});

describe("absolute", () => {
  it("resolves root-relative paths against the site origin", () => {
    expect(absolute("/hire/")).toBe(`${ORIGIN}/hire/`);
    expect(absolute("/hire.md")).toBe(`${ORIGIN}/hire.md`);
    expect(absolute("/")).toBe(`${ORIGIN}/`);
  });

  it("leaves absolute URLs alone", () => {
    expect(absolute("https://example.com/x")).toBe("https://example.com/x");
  });
});

describe("isoDate", () => {
  it("formats in UTC, not the local day", () => {
    expect(isoDate(new Date("2026-12-05T00:00:00Z"))).toBe("2026-12-05");
    expect(isoDate(new Date("2026-12-05T23:59:59Z"))).toBe("2026-12-05");
  });
});

describe("absolutiseLinks", () => {
  it("rewrites Markdown links and images with root-relative targets", () => {
    expect(absolutiseLinks("[work](/work/)")).toBe(`[work](${ORIGIN}/work/)`);
    expect(absolutiseLinks("[home](/)")).toBe(`[home](${ORIGIN}/)`);
    expect(absolutiseLinks("![shot](/img/a.png)")).toBe(`![shot](${ORIGIN}/img/a.png)`);
  });

  it("rewrites every link in the document", () => {
    const output = absolutiseLinks("[a](/one/) and [b](/two/)");
    expect(output).toBe(`[a](${ORIGIN}/one/) and [b](${ORIGIN}/two/)`);
  });

  it("leaves absolute links, anchors, and bare paths alone", () => {
    expect(absolutiseLinks("[a](https://example.com/x)")).toBe("[a](https://example.com/x)");
    expect(absolutiseLinks("[a](#section)")).toBe("[a](#section)");
    expect(absolutiseLinks("see /work/ for details")).toBe("see /work/ for details");
  });
});

describe("markdownResponse", () => {
  it("serves Markdown with a charset", () => {
    const response = markdownResponse("# hi");
    expect(response.headers.get("Content-Type")).toBe("text/markdown; charset=utf-8");
  });

  it("returns the body unchanged", async () => {
    const body = "# Title\n\nBody with [link](/x/)\n";
    await expect(markdownResponse(body).text()).resolves.toBe(body);
  });
});

describe("markdownDocument", () => {
  const base = {
    title: "A Post",
    url: `${ORIGIN}/posts/a-post/`,
    body: "Intro with [work](/work/).\n",
  };

  it("writes metadata in a stable order", () => {
    const doc = markdownDocument({
      ...base,
      description: "Short summary.",
      published: "2026-12-05",
      updated: "2026-12-06",
    });
    const header = doc.split("\n").slice(0, 8);
    expect(header).toEqual([
      "# A Post",
      "",
      `Source: ${ORIGIN}/posts/a-post/`,
      "",
      "Summary: Short summary.",
      "Published: 2026-12-05",
      "Updated: 2026-12-06",
      "",
    ]);
  });

  it("omits optional lines instead of writing empty ones", () => {
    const doc = markdownDocument({ ...base, description: "" });
    expect(doc).not.toContain("Summary:");
    expect(doc).not.toContain("Published:");
    expect(doc).not.toContain("Updated:");
  });

  it("absolutises links in the body and trims it", () => {
    const doc = markdownDocument(base);
    expect(doc).toContain(`[work](${ORIGIN}/work/)`);
    expect(doc.endsWith("\n")).toBe(true);
    expect(doc).not.toMatch(/\n\n\n/);
  });

  it("survives an empty body", () => {
    expect(() => markdownDocument({ ...base, body: "" })).not.toThrow();
    expect(markdownDocument({ ...base, body: "" }).trim().endsWith("---")).toBe(true);
  });
});

describe("truncate", () => {
  it("returns short text unchanged", () => {
    expect(truncate("short", 10)).toBe("short");
    expect(truncate("exactly ten", 11)).toBe("exactly ten");
  });

  it("never exceeds the requested length", () => {
    const text =
      "Andrew builds agent systems and the infrastructure they run on, in Python and TypeScript.";
    for (let max = 4; max <= 100; max++) {
      expect(truncate(text, max).length).toBeLessThanOrEqual(max);
    }
  });

  it("cuts at a word boundary and appends an ellipsis", () => {
    expect(truncate("the quick brown fox", 12)).toBe("the quick...");
    expect(truncate("the quick brown fox", 10)).toBe("the...");
  });

  it("does not leave a dangling separator before the ellipsis", () => {
    expect(truncate("platforms, infrastructure, and agents", 14)).toBe("platforms...");
  });

  it("keeps an unbreakable token rather than returning only an ellipsis", () => {
    expect(truncate("aaaaaaaaaaaaaaaa", 10)).toBe("aaaaaaa...");
  });

  it("handles whitespace-only and degenerate budgets", () => {
    expect(truncate("          ", 4)).toBe("    ");
    expect(truncate("truncate me", 3)).toBe("tru");
    expect(truncate("truncate me", 0)).toBe("");
    expect(truncate("truncate me", -1)).toBe("");
  });

  it("breaks on newlines, not just spaces", () => {
    expect(truncate("first line\nsecond line", 14)).toBe("first line...");
  });
});
