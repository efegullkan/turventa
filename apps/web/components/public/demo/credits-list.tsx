import type { ImageCredit } from "@/lib/demo/credits";

interface CreditsListProps {
  credits: ImageCredit[];
  className?: string;
  itemClassName?: string;
}

/** One line per photograph: title (link to its Commons page), photographer, and the license (link to its terms). */
export function CreditsList({ credits, className, itemClassName = "text-xs leading-snug" }: CreditsListProps) {
  return (
    <ul className={className}>
      {credits.map((credit) => (
        <li key={credit.source} className={itemClassName}>
          <a href={credit.source} target="_blank" rel="noopener noreferrer" className="font-semibold text-[#2563EB] hover:underline">
            {credit.title}
          </a>
          <span className="text-muted">
            {" "}
            — Fotoğraf: {credit.author},{" "}
            <a href={credit.licenseUrl} target="_blank" rel="noopener noreferrer license" className="underline hover:text-dark">
              {credit.license}
            </a>
          </span>
        </li>
      ))}
    </ul>
  );
}

export const CREDITS_NOTE =
  "Bu sitedeki örnek fotoğraflar Wikimedia Commons'ta özgür lisanslarla (Creative Commons, CC0 ve benzeri) paylaşılmıştır. Lisans koşulları gereği fotoğrafçıların adı ve lisans bilgisi aşağıda yer alır; her fotoğraf kendi lisansı altındadır. Fotoğraflar yalnızca örnek amaçlıdır; gerçek acentelerin siteleri kendi görsellerini kullanır.";
