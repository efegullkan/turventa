/** A tour's day-by-day program, stored as a JSON-stringified array inside
 * the tour's existing `itinerary` text column — no schema migration needed.
 * Days can be merged into a single block (e.g. days 3–5 as one "Serbest
 * Zaman" entry) by giving it a `dayStart`/`dayEnd` range instead of a single
 * day number. */
export interface ItineraryDayBlock {
  id: string;
  dayStart: number;
  dayEnd: number;
  title: string;
  content: string;
}

function isDayBlock(value: unknown): value is ItineraryDayBlock {
  if (!value || typeof value !== "object") return false;
  const block = value as Record<string, unknown>;
  return (
    typeof block.id === "string" &&
    typeof block.dayStart === "number" &&
    typeof block.dayEnd === "number" &&
    typeof block.title === "string" &&
    typeof block.content === "string"
  );
}

/** Returns the parsed day blocks, or null if `raw` isn't in the structured
 * format — e.g. an older tour whose itinerary is still plain freeform text.
 * Callers should fall back to rendering `raw` as plain text in that case. */
export function parseItinerary(raw: string | null | undefined): ItineraryDayBlock[] | null {
  if (!raw) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!Array.isArray(parsed) || !parsed.every(isDayBlock)) return null;
  return [...(parsed as ItineraryDayBlock[])].sort((a, b) => a.dayStart - b.dayStart);
}

export function serializeItinerary(blocks: ItineraryDayBlock[]): string {
  return JSON.stringify(blocks);
}

/** True when there's nothing real to show — covers null/empty strings and
 * also the structured builder's "[]" (no days added yet), which is still a
 * non-empty string and would otherwise be mistaken for legacy freeform text. */
export function isItineraryEmpty(raw: string | null | undefined): boolean {
  if (!raw || !raw.trim()) return true;
  const blocks = parseItinerary(raw);
  return blocks !== null && blocks.length === 0;
}

export function dayRangeLabel(block: Pick<ItineraryDayBlock, "dayStart" | "dayEnd">): string {
  return block.dayStart === block.dayEnd ? `${block.dayStart}. Gün` : `${block.dayStart}–${block.dayEnd}. Gün`;
}
