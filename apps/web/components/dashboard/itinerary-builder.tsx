"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { parseItinerary, serializeItinerary, type ItineraryDayBlock } from "@/lib/itinerary";

function makeId(): string {
  return Math.random().toString(36).slice(2, 10);
}

interface ItineraryBuilderProps {
  name: string;
  defaultValue?: string | null;
}

/** Lets the agency build a tour's program day by day instead of one free
 * text block — add/remove days, and merge a run of days (e.g. 3–5, all
 * "Serbest Zaman") into a single entry by widening its end day. Serializes
 * to JSON into the same hidden `itinerary` field the form already posts;
 * see lib/itinerary.ts for the format and the legacy-text fallback. */
export function ItineraryBuilder({ name, defaultValue }: ItineraryBuilderProps) {
  const [blocks, setBlocks] = useState<ItineraryDayBlock[]>(() => parseItinerary(defaultValue) ?? []);

  function addBlock() {
    const nextDay = blocks.reduce((max, block) => Math.max(max, block.dayEnd), 0) + 1;
    setBlocks((prev) => [...prev, { id: makeId(), dayStart: nextDay, dayEnd: nextDay, title: "", content: "" }]);
  }

  function updateBlock(id: string, patch: Partial<ItineraryDayBlock>) {
    setBlocks((prev) => prev.map((block) => (block.id === id ? { ...block, ...patch } : block)));
  }

  function removeBlock(id: string) {
    setBlocks((prev) => prev.filter((block) => block.id !== id));
  }

  return (
    <div>
      <input type="hidden" name={name} value={serializeItinerary(blocks)} />

      {blocks.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border bg-surface px-4 py-8 text-center text-sm text-muted">
          Henüz gün eklenmedi. Programınızı gün gün eklemek için aşağıdaki butonu kullanın.
        </p>
      ) : (
        <div className="divide-y divide-border">
          {blocks.map((block) => (
            <div key={block.id} className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row">
              <div className="flex shrink-0 items-center gap-1.5">
                <span className="text-xs font-medium text-muted">Gün</span>
                <Input
                  type="number"
                  min={1}
                  value={block.dayStart}
                  onChange={(event) => {
                    const value = Math.max(1, Number(event.target.value) || 1);
                    updateBlock(block.id, { dayStart: value, dayEnd: Math.max(value, block.dayEnd) });
                  }}
                  className="h-9 w-14 px-2 text-center"
                  aria-label="Başlangıç günü"
                />
                <span className="text-muted">–</span>
                <Input
                  type="number"
                  min={block.dayStart}
                  value={block.dayEnd}
                  onChange={(event) => {
                    const value = Math.max(block.dayStart, Number(event.target.value) || block.dayStart);
                    updateBlock(block.id, { dayEnd: value });
                  }}
                  className="h-9 w-14 px-2 text-center"
                  aria-label="Bitiş günü"
                />
              </div>

              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex items-center gap-2">
                  <Input
                    value={block.title}
                    onChange={(event) => updateBlock(block.id, { title: event.target.value })}
                    placeholder="Örn. Varış ve Otele Yerleşme"
                    className="h-9 flex-1"
                  />
                  <button
                    type="button"
                    onClick={() => removeBlock(block.id)}
                    aria-label="Günü sil"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-muted hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <Textarea
                  rows={2}
                  value={block.content}
                  onChange={(event) => updateBlock(block.id, { content: event.target.value })}
                  placeholder="O gün / günlerde neler yapılacağını açıklayın"
                  className="text-sm"
                />
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="mt-4 flex items-center gap-3">
        <Button type="button" variant="outline" size="sm" onClick={addBlock}>
          <Plus className="h-4 w-4" />
          Gün Ekle
        </Button>
        <p className="text-xs text-muted">
          Günleri birleştirmek için bitiş gününü ileri alın — örn. 3-5. Gün &quot;Serbest Zaman&quot; için 3 ve 5
          girin.
        </p>
      </div>
    </div>
  );
}
