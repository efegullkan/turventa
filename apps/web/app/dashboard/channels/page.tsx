import { Share2 } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/ui/empty-state";

export default function ChannelsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Satış Kanalları"
        subtitle="Turlarınızı sattığınız farklı kanalları buradan yönetin."
      />

      <EmptyState
        icon={<Share2 className="h-5 w-5" />}
        title="Satış kanalı yönetimi yakında"
        description="Web sitesi, acente ortakları ve diğer satış kanallarınızı burada tanımlayıp performanslarını karşılaştırabileceksiniz."
      />
    </div>
  );
}
