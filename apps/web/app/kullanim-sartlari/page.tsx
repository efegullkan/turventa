import { legalMetadata, PlatformLegalPage } from "@/components/legal/platform-legal-page";

export const metadata = legalMetadata("kullanim-sartlari");

export default function Page() {
  return <PlatformLegalPage slug="kullanim-sartlari" />;
}
