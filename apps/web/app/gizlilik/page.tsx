import { legalMetadata, PlatformLegalPage } from "@/components/legal/platform-legal-page";

export const metadata = legalMetadata("gizlilik");

export default function Page() {
  return <PlatformLegalPage slug="gizlilik" />;
}
