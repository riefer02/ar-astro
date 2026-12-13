const LOCALE = "en-US";

/**
 * Content dates are date-only (`pubDate: 2026-12-05` parses as UTC midnight),
 * so they are formatted in UTC. Formatting in the build machine's local zone
 * shifted every date back a day in the Americas and made the output depend on
 * where the build ran.
 */
const utcFormatter = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(LOCALE, { timeZone: "UTC", ...options });

const longDate = utcFormatter({ year: "numeric", month: "long", day: "numeric" });
const shortDate = utcFormatter({ month: "short", day: "numeric" });
const monthYear = utcFormatter({ month: "short", year: "numeric" });

export const formatDate = (date: Date | string): string => longDate.format(new Date(date));

export const formatDateShort = (date: Date | string): string =>
  shortDate.format(new Date(date));

export const formatMonthYear = (date: Date | string): string =>
  monthYear.format(new Date(date));

export const getReadingTime = (content: string): string => {
  const plain = content
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`[^`]*`/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[#>*_~\-]/g, "")
    .replace(/\s+/g, " ");
  const words = plain.trim().split(/\s+/).filter(Boolean).length;
  const readingTime = Math.ceil(words / 200);
  return `${Math.max(readingTime, 1)} min read`;
};
