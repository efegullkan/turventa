import { LEGAL_VERSION } from "@turventa/shared";

/**
 * Who is behind Turventa, as it must appear in the legal texts (the KVKK
 * "veri sorumlusu" identity, the contracting party, the court). These are
 * business facts only the company can supply — they come from environment
 * variables (see .env.example) and are never invented here. While any is
 * missing, the pages show a clearly marked draft notice and bracketed
 * placeholders instead of pretending to be final.
 */
export const COMPANY = {
  name: process.env.NEXT_PUBLIC_LEGAL_COMPANY_NAME ?? "",
  address: process.env.NEXT_PUBLIC_LEGAL_COMPANY_ADDRESS ?? "",
  /** Where data-subject (KVKK) requests and legal notices are received. */
  email: process.env.NEXT_PUBLIC_LEGAL_EMAIL ?? "",
  mersis: process.env.NEXT_PUBLIC_LEGAL_MERSIS ?? "",
  /** City whose courts and enforcement offices have jurisdiction. */
  city: process.env.NEXT_PUBLIC_LEGAL_CITY ?? "",
};

export type CompanyInfo = typeof COMPANY;

const REQUIRED_FIELDS: Array<keyof CompanyInfo> = ["name", "address", "email", "city"];

/** True once every field the texts depend on has been filled in. */
export function isCompanyInfoComplete(company: CompanyInfo = COMPANY): boolean {
  return REQUIRED_FIELDS.every((key) => company[key].trim() !== "");
}

/** A company field for use inside a sentence: its value, or a visible [placeholder]. */
export function companyField(value: string, placeholder: string): string {
  return value.trim() !== "" ? value.trim() : `[${placeholder}]`;
}

/** "5 Kasım 2026" from the legal version (which is a date). */
export function formatLegalDate(version: string = LEGAL_VERSION): string {
  return new Date(`${version}T00:00:00`).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" });
}

export const LEGAL_PAGES = [
  { href: "/kullanim-sartlari", label: "Kullanım Şartları" },
  { href: "/gizlilik", label: "Gizlilik Politikası" },
  { href: "/kvkk", label: "KVKK Aydınlatma Metni" },
  { href: "/cerez-politikasi", label: "Çerez Politikası" },
  { href: "/veri-isleme-sozlesmesi", label: "Veri İşleme Sözleşmesi" },
] as const;
