import { legalMetadata, PlatformLegalPage } from "@/components/legal/platform-legal-page";

export const metadata = legalMetadata("veri-isleme-sozlesmesi");

export default function Page() {
  return <PlatformLegalPage slug="veri-isleme-sozlesmesi" />;
}
