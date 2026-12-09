import type { Metadata } from "next";
import { MarketingHeader } from "@/components/marketing/header";
import { MarketingFooter } from "@/components/marketing/footer";
import { COMPANY, isCompanyInfoComplete, LEGAL_PAGES } from "@/lib/legal";
import { getPlatformDocuments } from "@/lib/legal-content";
import { LegalDocumentView } from "./legal-document-view";

/** Metadata for one of Turventa's own legal pages. */
export function legalMetadata(slug: string): Metadata {
  const doc = getPlatformDocuments(COMPANY)[slug];
  return { title: doc.title, description: doc.description };
}

/** The shared page shell for Turventa's own legal texts (terms, privacy, KVKK, cookies, DPA). */
export function PlatformLegalPage({ slug }: { slug: string }) {
  const doc = getPlatformDocuments(COMPANY)[slug];
  const related = LEGAL_PAGES.filter((page) => page.href !== `/${slug}`);

  return (
    <>
      <MarketingHeader />
      <main className="bg-white">
        <LegalDocumentView doc={doc} draftNotice={!isCompanyInfoComplete()} related={related} />
      </main>
      <MarketingFooter />
    </>
  );
}
