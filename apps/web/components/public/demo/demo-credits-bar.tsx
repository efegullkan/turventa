import Link from "next/link";

/** Permanent line at the foot of every demo site: the photos are free-licensed and credited on their own page. */
export function DemoCreditsBar({ agencySlug }: { agencySlug: string }) {
  return (
    <div data-print-hide className="bg-dark px-4 pb-20 pt-3 text-center text-xs text-white/70 sm:pb-16">
      Bu demodaki fotoğraflar Wikimedia Commons&apos;ta özgür lisansla paylaşılmıştır.{" "}
      <Link href={`/agency/${agencySlug}/fotograf-kaynaklari`} className="font-semibold text-white underline underline-offset-2 hover:text-white/90">
        Fotoğraf kaynakları
      </Link>
    </div>
  );
}
