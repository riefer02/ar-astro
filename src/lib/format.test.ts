import { describe, expect, it } from "vitest";
import { formatDate, formatDateShort, formatMonthYear, getReadingTime } from "./format";

describe("date formatting", () => {
  // Content dates are date-only, so they must render as the same calendar day
  // in every timezone. Both the Date and the string form are exercised.
  it("formats the calendar day, not the local one", () => {
    expect(formatDate(new Date("2026-12-05"))).toBe("December 5, 2026");
    expect(formatDate("2026-12-05")).toBe("December 5, 2026");
  });

  it("formats the short and month-year forms", () => {
    expect(formatDateShort("2026-12-05")).toBe("Dec 5");
    expect(formatMonthYear("2026-12-05")).toBe("Dec 2026");
  });

  it("keeps the day and month stable across US and UTC offsets", () => {
    // A UTC-midnight date is still the previous evening in the Americas.
    const midnight = new Date("2026-01-01T00:00:00Z");
    expect(formatDate(midnight)).toBe("January 1, 2026");
    expect(formatMonthYear(midnight)).toBe("Jan 2026");
  });
});

describe("getReadingTime", () => {
  const words = (count: number) => Array.from({ length: count }, () => "word").join(" ");

  it("never reports less than a minute", () => {
    expect(getReadingTime("")).toBe("1 min read");
    expect(getReadingTime("a single sentence.")).toBe("1 min read");
  });

  it("rounds up at 200 words", () => {
    expect(getReadingTime(words(200))).toBe("1 min read");
    expect(getReadingTime(words(201))).toBe("2 min read");
    expect(getReadingTime(words(400))).toBe("2 min read");
  });

  it("ignores code blocks, inline code, image URLs, and link URLs", () => {
    const markdown = [
      "```ts",
      "const ignored = " + words(300),
      "```",
      "Read [the docs](https://example.com/" + "x".repeat(300) + ").",
      "![alt text](/images/" + "y".repeat(300) + ".png)",
      "`inline code " + "z".repeat(300) + "`",
    ].join("\n");
    expect(getReadingTime(markdown)).toBe("1 min read");
  });

  it("keeps link text as words", () => {
    // 199 plain words plus the two words of link text crosses the 200 boundary;
    // the URL must not count on its own.
    expect(getReadingTime(words(199) + " [link text](https://example.com)")).toBe("2 min read");
    expect(getReadingTime(words(198) + " [link text](https://example.com)")).toBe("1 min read");
  });
});
