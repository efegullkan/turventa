import { legalMetadata, PlatformLegalPage } from "@/components/legal/platform-legal-page";

export const metadata = legalMetadata("cerez-politikasi");

export default function Page() {
  return <PlatformLegalPage slug="cerez-politikasi" />;
}
