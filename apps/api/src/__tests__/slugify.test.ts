import { describe, expect, it } from "vitest";
import { slugify } from "../utils/slugify";

describe("slugify", () => {
  it("transliterates Turkish characters to their ASCII equivalents", () => {
    expect(slugify("Güvenlik ve Şehir Turu")).toBe("guvenlik-ve-sehir-turu");
  });

  it("handles every Turkish special character, both cases", () => {
    expect(slugify("çÇğĞıİöÖşŞüÜ")).toBe("ccggiioossuu");
  });

  it("correctly folds dotted/dotless I without leaving a combining mark", () => {
    // JS's locale-insensitive toLowerCase() turns "İ" into "i" + U+0307
    // (combining dot above) if handled naively — assert the clean result.
    expect(slugify("İstanbul Boğaz Turu")).toBe("istanbul-bogaz-turu");
    expect(slugify("İSTANBUL")).toBe("istanbul");
    expect(Array.from(slugify("İ"))).toEqual(["i"]);
  });

  it("lowercases plain ASCII and collapses whitespace into single hyphens", () => {
    expect(slugify("Kapadokya   Balon   Turu")).toBe("kapadokya-balon-turu");
  });

  it("strips punctuation that isn't part of the allowed slug alphabet", () => {
    expect(slugify("Ayvalık & Cunda: Tekne Turu!")).toBe("ayvalik-cunda-tekne-turu");
  });

  it("collapses duplicate hyphens and trims leading/trailing ones", () => {
    expect(slugify("--Toros Dağları--")).toBe("toros-daglari");
    expect(slugify("Ağrı  -  Dağı")).toBe("agri-dagi");
  });

  it("returns an empty string for input with no sluggable characters", () => {
    expect(slugify("!!!")).toBe("");
    expect(slugify("   ")).toBe("");
  });

  it("is idempotent — slugifying an already-clean slug returns it unchanged", () => {
    const once = slugify("Pamukkale Hierapolis Turu");
    expect(slugify(once)).toBe(once);
  });
});
