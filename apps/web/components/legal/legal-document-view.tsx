import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import type { LegalBlock, LegalDocument } from "@/lib/legal-content";
import { formatLegalDate } from "@/lib/legal";

function Block({ block }: { block: LegalBlock }) {
  if (block.type === "p") {
    return <p className="text-[15px] leading-7 text-[#344054]">{block.text}</p>;
  }
  if (block.type === "ul") {
    return (
      <ul className="list-disc space-y-2 pl-5 text-[15px] leading-7 text-[#344054] marker:text-[#98A2B3]">
        {block.items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    );
  }
  return (
    <div className="overflow-x-auto rounded-xl border border-[#E4E7EC]">
      <table className="w-full min-w-[480px] text-left text-sm">
        <thead className="bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wide text-[#475467]">
          <tr>
            {block.head.map((cell) => (
              <th key={cell} className="px-4 py-3">
                {cell}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#E4E7EC]">
          {block.rows.map((row) => (
            <tr key={row[0]}>
              {row.map((cell, index) => (
                <td key={`${row[0]}-${index}`} className={index === 0 ? "px-4 py-3 align-top font-medium text-[#101828]" : "px-4 py-3 align-top leading-6 text-[#344054]"}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

interface LegalDocumentViewProps {
  doc: LegalDocument;
  /** Shown above the text while the company details are still blank. */
  draftNotice?: boolean;
  /** Links to the other documents, at the bottom of the page. */
  related?: ReadonlyArray<{ href: string; label: string }>;
  /** Inside an agency site the page banner already shows the title, so the heading is kept for screen readers only. */
  compact?: boolean;
}

/** One layout for every legal text: title, date, table of contents, numbered sections. */
export function LegalDocumentView({ doc, draftNotice = false, related, compact = false }: LegalDocumentViewProps) {
  return (
    <article className={compact ? "py-12" : "py-14 sm:py-20"}>
      <div className="container max-w-5xl">
        {draftNotice ? (
          <div className="mb-8 flex gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
            <p>
              <strong>Taslak metin.</strong> Şirket bilgileri (unvan, adres, e-posta, şehir) henüz girilmediği için köşeli parantezli
              alanlar boştur. Yayına almadan önce bilgileri tamamlayın ve metni bir hukukçuya inceletin.
            </p>
          </div>
        ) : null}

        <header className="max-w-3xl">
          <h1 className={compact ? "sr-only" : "text-3xl font-bold tracking-tight text-[#101828] sm:text-4xl"}>{doc.title}</h1>
          <p className="mt-2 text-sm text-[#667085]">Son güncelleme: {formatLegalDate()}</p>
          <p className="mt-5 text-base leading-7 text-[#475467]">{doc.intro}</p>
        </header>

        <div className="mt-10 grid gap-10 lg:grid-cols-[220px_1fr]">
          <nav aria-label="İçindekiler" className="hidden lg:block">
            <div className="sticky top-28 space-y-1 text-sm">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#98A2B3]">İçindekiler</p>
              {doc.sections.map((section) => (
                <a key={section.id} href={`#${section.id}`} className="block rounded-md px-2 py-1.5 text-[#475467] transition-colors hover:bg-[#F2F4F7] hover:text-[#101828]">
                  {section.title}
                </a>
              ))}
            </div>
          </nav>

          <div className="max-w-3xl space-y-10">
            {doc.sections.map((section) => (
              <section key={section.id} id={section.id} className="scroll-mt-28 space-y-4">
                <h2 className="text-xl font-semibold text-[#101828]">{section.title}</h2>
                {section.blocks.map((block, index) => (
                  <Block key={`${section.id}-${index}`} block={block} />
                ))}
              </section>
            ))}

            {related && related.length > 0 ? (
              <aside className="border-t border-[#E4E7EC] pt-6">
                <p className="text-sm font-semibold text-[#101828]">Diğer yasal metinler</p>
                <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm">
                  {related.map((link) => (
                    <li key={link.href}>
                      <Link href={link.href} className="text-brand hover:underline">
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </aside>
            ) : null}
          </div>
        </div>
      </div>
    </article>
  );
}
