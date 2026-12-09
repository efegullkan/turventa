"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ImagePlus,
  Plus,
  Trash2,
  Copy,
  Eye,
  EyeOff,
  ChevronUp,
  ChevronDown,
  X,
  GripVertical,
  Image as ImageIcon,
  Sparkles,
  LayoutGrid,
  MapPin,
  Megaphone,
  Info,
  ShieldCheck,
  BarChart3,
  Images,
  HelpCircle,
  MessageCircle,
  Phone,
  FileText,
} from "lucide-react";
import type {
  AboutSectionConfig,
  ContactSectionConfig,
  CategoriesSectionConfig,
  CustomContentSectionConfig,
  DestinationsSectionConfig,
  FaqSectionConfig,
  FeaturedToursSectionConfig,
  GallerySectionConfig,
  HeroSectionConfig,
  PromoSectionConfig,
  StatsSectionConfig,
  TourDTO,
  WebsitePageMetaDTO,
  WebsitePageType,
  WebsiteSectionConfig,
  WebsiteSectionDTO,
  WebsiteSectionType,
  WhatsappCtaSectionConfig,
  WhyUsSectionConfig,
} from "@turventa/shared";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Modal } from "@/components/ui/modal";
import { EmptyState } from "@/components/ui/empty-state";
import { apiClient, ApiClientError } from "@/lib/api-client";
import { websiteStudioApi } from "@/lib/website-studio-api";
import { useAuthContext } from "@/lib/auth-context";
import { cn } from "@/lib/utils";

const SECTION_TYPES: WebsiteSectionType[] = [
  "hero",
  "featured_tours",
  "categories",
  "destinations",
  "promo",
  "about",
  "why_us",
  "stats",
  "gallery",
  "faq",
  "whatsapp_cta",
  "contact",
  "custom_content",
];

const SECTION_LABELS_TR: Record<WebsiteSectionType, string> = {
  hero: "Kapak Alanı",
  featured_tours: "Öne Çıkan Turlar",
  categories: "Popüler Kategoriler",
  destinations: "Gezi Noktası Kartları",
  promo: "Kampanya / Özel Teklif",
  about: "Acente Tanıtımı",
  why_us: "Neden Bizi Seçmelisiniz?",
  stats: "İstatistikler",
  gallery: "Görsel Galeri",
  faq: "Sık Sorulan Sorular",
  whatsapp_cta: "WhatsApp İletişim Alanı",
  contact: "İletişim Bilgileri",
  custom_content: "Özel Metin ve Görsel",
};

const PAGE_LABELS_TR: Record<WebsitePageType, string> = {
  home: "Ana Sayfa",
  tours: "Turlar",
  about: "Hakkımızda",
  contact: "İletişim",
};

const SECTION_ICONS: Record<WebsiteSectionType, React.ComponentType<{ className?: string }>> = {
  hero: ImageIcon,
  featured_tours: Sparkles,
  categories: LayoutGrid,
  destinations: MapPin,
  promo: Megaphone,
  about: Info,
  why_us: ShieldCheck,
  stats: BarChart3,
  gallery: Images,
  faq: HelpCircle,
  whatsapp_cta: MessageCircle,
  contact: Phone,
  custom_content: FileText,
};

export default function WebsitePagesPage() {
  const { token } = useAuthContext();
  const [sections, setSections] = useState<WebsiteSectionDTO[]>([]);
  const [pageMeta, setPageMeta] = useState<WebsitePageMetaDTO[]>([]);
  const [tours, setTours] = useState<TourDTO[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [showAddModal, setShowAddModal] = useState(false);
  const [editingSection, setEditingSection] = useState<WebsiteSectionDTO | null>(null);
  const [editingConfig, setEditingConfig] = useState<WebsiteSectionConfig | null>(null);
  const [isSavingSection, setIsSavingSection] = useState(false);
  const [sectionError, setSectionError] = useState<string | null>(null);

  const [editingPage, setEditingPage] = useState<WebsitePageMetaDTO | null>(null);
  const [isSavingPage, setIsSavingPage] = useState(false);

  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const [isReordering, setIsReordering] = useState(false);

  const [showSeoInfo, setShowSeoInfo] = useState(false);

  const [hasUnpublishedChanges, setHasUnpublishedChanges] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [publishMessage, setPublishMessage] = useState<string | null>(null);
  const [publishError, setPublishError] = useState<string | null>(null);

  const load = useCallback(() => {
    if (!token) return;
    setIsLoading(true);
    Promise.all([
      websiteStudioApi.listSections(token),
      websiteStudioApi.listPageMeta(token),
      apiClient.get<TourDTO[]>("/tours", token),
      websiteStudioApi.getOverview(token),
    ])
      .then(([s, p, t, overview]) => {
        setSections(s);
        setPageMeta(p);
        setTours(t);
        setHasUnpublishedChanges(overview.settings.hasUnpublishedChanges);
      })
      .catch((err) => setError(err instanceof ApiClientError ? err.message : "Veriler yüklenemedi."))
      .finally(() => setIsLoading(false));
  }, [token]);

  useEffect(load, [load]);

  async function handlePublish() {
    if (!token) return;
    setPublishError(null);
    setIsPublishing(true);
    try {
      await websiteStudioApi.publish(token);
      setHasUnpublishedChanges(false);
      setPublishMessage("Siteniz yayınlandı.");
    } catch (err) {
      setPublishError(err instanceof ApiClientError ? err.message : "Yayınlama başarısız oldu.");
    } finally {
      setIsPublishing(false);
    }
  }

  async function handleAddSection(type: WebsiteSectionType) {
    if (!token) return;
    setShowAddModal(false);
    try {
      const created = await websiteStudioApi.addSection(type, token);
      setSections((prev) => [...prev, created]);
      setEditingSection(created);
      setEditingConfig(created.config);
      setHasUnpublishedChanges(true);
      setPublishMessage(null);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Bölüm eklenemedi.");
    }
  }

  async function handleMove(section: WebsiteSectionDTO, direction: "up" | "down") {
    if (!token) return;
    const index = sections.findIndex((s) => s.id === section.id);
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= sections.length) return;
    const reordered = [...sections];
    [reordered[index], reordered[targetIndex]] = [reordered[targetIndex], reordered[index]];
    setSections(reordered);
    setBusyId(section.id);
    try {
      const updated = await websiteStudioApi.reorderSections(reordered.map((s) => s.id), token);
      setSections(updated);
      setHasUnpublishedChanges(true);
      setPublishMessage(null);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Sıralama değiştirilemedi.");
      load();
    } finally {
      setBusyId(null);
    }
  }

  async function persistOrder(ordered: WebsiteSectionDTO[]) {
    if (!token) return;
    setIsReordering(true);
    try {
      const updated = await websiteStudioApi.reorderSections(ordered.map((s) => s.id), token);
      setSections(updated);
      setHasUnpublishedChanges(true);
      setPublishMessage(null);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Sıralama değiştirilemedi.");
      load();
    } finally {
      setIsReordering(false);
    }
  }

  function handleDrop(targetId: string) {
    const fromId = draggedId;
    setDraggedId(null);
    setDragOverId(null);
    if (!fromId || fromId === targetId) return;

    const current = [...sections];
    const fromIndex = current.findIndex((s) => s.id === fromId);
    const toIndex = current.findIndex((s) => s.id === targetId);
    if (fromIndex === -1 || toIndex === -1) return;

    const [moved] = current.splice(fromIndex, 1);
    current.splice(toIndex, 0, moved);
    setSections(current);
    persistOrder(current);
  }

  async function handleToggleVisibility(section: WebsiteSectionDTO) {
    if (!token) return;
    setBusyId(section.id);
    try {
      const updated = await websiteStudioApi.setSectionVisibility(section.id, !section.isVisible, token);
      setSections((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
      setHasUnpublishedChanges(true);
      setPublishMessage(null);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Görünürlük değiştirilemedi.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDuplicate(section: WebsiteSectionDTO) {
    if (!token) return;
    setBusyId(section.id);
    try {
      const created = await websiteStudioApi.duplicateSection(section.id, token);
      setSections((prev) => [...prev, created]);
      setHasUnpublishedChanges(true);
      setPublishMessage(null);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Bölüm kopyalanamadı.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete() {
    if (!token || !pendingDeleteId) return;
    setBusyId(pendingDeleteId);
    try {
      await websiteStudioApi.deleteSection(pendingDeleteId, token);
      setSections((prev) => prev.filter((s) => s.id !== pendingDeleteId));
      setPendingDeleteId(null);
      setHasUnpublishedChanges(true);
      setPublishMessage(null);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Bölüm silinemedi.");
    } finally {
      setBusyId(null);
    }
  }

  function openEdit(section: WebsiteSectionDTO) {
    setSectionError(null);
    setEditingSection(section);
    setEditingConfig(section.config);
  }

  async function handleSaveSection() {
    if (!token || !editingSection || !editingConfig) return;
    setIsSavingSection(true);
    setSectionError(null);
    try {
      const updated = await websiteStudioApi.updateSection(editingSection.id, editingConfig, token);
      setSections((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
      setEditingSection(null);
      setEditingConfig(null);
      setHasUnpublishedChanges(true);
      setPublishMessage(null);
    } catch (err) {
      setSectionError(err instanceof ApiClientError ? err.message : "Kaydedilemedi.");
    } finally {
      setIsSavingSection(false);
    }
  }

  async function handleSavePageMeta(input: { seoTitle: string | null; seoDescription: string | null }) {
    if (!token || !editingPage) return;
    setIsSavingPage(true);
    try {
      const updated = await websiteStudioApi.updatePageMeta(editingPage.pageType, input, token);
      setPageMeta((prev) => prev.map((p) => (p.pageType === updated.pageType ? updated : p)));
      setEditingPage(null);
      setHasUnpublishedChanges(true);
      setPublishMessage(null);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "SEO bilgileri kaydedilemedi.");
    } finally {
      setIsSavingPage(false);
    }
  }

  if (isLoading) return <p className="text-sm text-muted">Yükleniyor...</p>;

  return (
    <div className="space-y-6">
      {error ? <p className="text-sm text-rose-600">{error}</p> : null}

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <div>
            <CardTitle>Ana Sayfa Bölümleri</CardTitle>
            {sections.length > 1 ? (
              <p className="mt-1 flex items-center gap-1 text-xs text-muted">
                Sırasını değiştirmek için <GripVertical className="h-3.5 w-3.5" /> simgesinden tutup sürükleyin.
              </p>
            ) : null}
          </div>
          <Button size="sm" onClick={() => setShowAddModal(true)}>
            <Plus className="h-4 w-4" />
            Bölüm Ekle
          </Button>
        </CardHeader>
        <CardContent>
          {sections.length === 0 ? (
            <EmptyState
              title="Henüz bölüm eklenmedi"
              description="Ana sayfanızı oluşturmak için bölüm ekleyin."
              action={<Button onClick={() => setShowAddModal(true)}>Bölüm Ekle</Button>}
            />
          ) : (
            <ul className="space-y-2">
              {sections.map((section, index) => {
                const SectionIcon = SECTION_ICONS[section.type];
                const isDragging = draggedId === section.id;
                const isDragTarget = dragOverId === section.id && draggedId !== null && draggedId !== section.id;

                return (
                  <li
                    key={section.id}
                    draggable={!isReordering}
                    onDragStart={(e) => {
                      setDraggedId(section.id);
                      e.dataTransfer.effectAllowed = "move";
                    }}
                    onDragEnter={(e) => {
                      e.preventDefault();
                      if (draggedId && draggedId !== section.id) setDragOverId(section.id);
                    }}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      handleDrop(section.id);
                    }}
                    onDragEnd={() => {
                      setDraggedId(null);
                      setDragOverId(null);
                    }}
                    className={cn(
                      "flex items-center gap-3 rounded-lg border bg-white p-3 transition-colors",
                      isDragTarget ? "border-brand bg-brand/5" : "border-border",
                      isDragging && "opacity-40",
                      (busyId === section.id || isReordering) && !isDragging && "opacity-60"
                    )}
                  >
                    <div
                      className="flex shrink-0 cursor-grab touch-none items-center text-muted hover:text-dark active:cursor-grabbing"
                      title="Sürükleyerek sırala"
                    >
                      <GripVertical className="h-5 w-5" />
                    </div>

                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand">
                      <SectionIcon className="h-4 w-4" />
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium text-dark">{SECTION_LABELS_TR[section.type]}</p>
                        {!section.isVisible ? <Badge variant="neutral">Gizli</Badge> : null}
                      </div>
                      <p className="truncate text-xs text-muted">{summarizeSection(section)}</p>
                    </div>

                    <div className="hidden shrink-0 flex-col sm:flex">
                      <button
                        type="button"
                        disabled={index === 0 || busyId === section.id || isReordering}
                        onClick={() => handleMove(section, "up")}
                        className="text-muted hover:text-dark disabled:opacity-30"
                        aria-label="Yukarı taşı"
                      >
                        <ChevronUp className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        disabled={index === sections.length - 1 || busyId === section.id || isReordering}
                        onClick={() => handleMove(section, "down")}
                        className="text-muted hover:text-dark disabled:opacity-30"
                        aria-label="Aşağı taşı"
                      >
                        <ChevronDown className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <Button variant="ghost" size="icon" onClick={() => handleToggleVisibility(section)} disabled={busyId === section.id} title={section.isVisible ? "Gizle" : "Göster"}>
                        {section.isVisible ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => handleDuplicate(section)} disabled={busyId === section.id} title="Kopyala">
                        <Copy className="h-4 w-4" />
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => openEdit(section)}>
                        Düzenle
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => setPendingDeleteId(section.id)} title="Sil">
                        <Trash2 className="h-4 w-4 text-rose-600" />
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>Sayfa SEO Ayarları</CardTitle>
          <button
            type="button"
            onClick={() => setShowSeoInfo(true)}
            className="text-sm font-medium text-brand hover:underline"
          >
            SEO Nedir?
          </button>
        </CardHeader>
        <CardContent className="space-y-2">
          {pageMeta.map((page) => (
            <div key={page.pageType} className="flex items-center justify-between rounded-lg border border-border p-3">
              <div className="min-w-0">
                <p className="text-sm font-medium text-dark">{PAGE_LABELS_TR[page.pageType]}</p>
                <p className="truncate text-xs text-muted">{page.seoTitle || "SEO başlığı belirlenmedi"}</p>
              </div>
              <Button variant="outline" size="sm" onClick={() => setEditingPage(page)}>
                Düzenle
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>

      <Modal open={showSeoInfo} onClose={() => setShowSeoInfo(false)} title="SEO Nedir?">
        <div className="space-y-3 text-sm text-dark">
          <p>
            <strong>SEO</strong> (Arama Motoru Optimizasyonu), web sitenizin Google gibi arama motorlarında daha
            kolay bulunmasını sağlayan basit ayarlardır.
          </p>
          <p>
            Örneğin bir müşteri Google&apos;da &ldquo;İstanbul tur şirketi&rdquo; diye arama yaptığında, sitenizin
            sonuçlarda üst sıralarda ve düzgün görünmesi için her sayfanın bir başlığı ve kısa açıklaması olması
            işinize yarar.
          </p>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>
              <strong>SEO Başlığı:</strong> Google sonuçlarında mavi, tıklanabilir başlık olarak görünen metindir.
            </li>
            <li>
              <strong>SEO Açıklaması:</strong> Başlığın altında çıkan kısa özettir; müşteriyi sitenize tıklamaya
              ikna eder.
            </li>
          </ul>
          <p className="text-muted">
            Bu alanları doldurmak zorunlu değildir, ama doldurursanız siteniz arama sonuçlarında daha profesyonel
            görünür ve daha çok müşteriye ulaşabilirsiniz.
          </p>
          <div className="flex justify-end pt-1">
            <Button variant="outline" onClick={() => setShowSeoInfo(false)}>
              Anladım
            </Button>
          </div>
        </div>
      </Modal>

      <Modal open={showAddModal} onClose={() => setShowAddModal(false)} title="Bölüm Ekle" description="Ana sayfanıza eklemek istediğiniz bölüm türünü seçin.">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {SECTION_TYPES.map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => handleAddSection(type)}
              className="rounded-lg border border-border px-3 py-2.5 text-left text-sm font-medium text-dark hover:border-brand/40 hover:bg-brand/5"
            >
              {SECTION_LABELS_TR[type]}
            </button>
          ))}
        </div>
      </Modal>

      <Modal open={!!pendingDeleteId} onClose={() => setPendingDeleteId(null)} title="Bölümü sil" description="Bu bölümü silmek istediğinize emin misiniz? Bu işlem geri alınamaz.">
        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={() => setPendingDeleteId(null)}>
            Vazgeç
          </Button>
          <Button variant="danger" onClick={handleDelete} disabled={busyId === pendingDeleteId}>
            Sil
          </Button>
        </div>
      </Modal>

      <Modal
        open={!!editingSection}
        onClose={() => {
          setEditingSection(null);
          setEditingConfig(null);
        }}
        title={editingSection ? SECTION_LABELS_TR[editingSection.type] : undefined}
        className="max-w-2xl"
      >
        {editingSection && editingConfig ? (
          <div className="max-h-[70vh] space-y-4 overflow-y-auto pr-1">
            <SectionConfigForm
              type={editingSection.type}
              config={editingConfig}
              onChange={setEditingConfig}
              tours={tours}
              token={token ?? ""}
            />
            {sectionError ? <p className="text-sm text-rose-600">{sectionError}</p> : null}
            <div className="flex justify-end gap-3 border-t border-border pt-4">
              <Button
                variant="outline"
                onClick={() => {
                  setEditingSection(null);
                  setEditingConfig(null);
                }}
              >
                Vazgeç
              </Button>
              <Button onClick={handleSaveSection} disabled={isSavingSection}>
                {isSavingSection ? "Kaydediliyor..." : "Kaydet"}
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>

      <PageMetaModal page={editingPage} onClose={() => setEditingPage(null)} onSave={handleSavePageMeta} isSaving={isSavingPage} />

      {hasUnpublishedChanges ? (
        <div className="sticky bottom-4 flex flex-col gap-3 rounded-xl border border-brand/30 bg-brand/5 p-4 shadow-lifted backdrop-blur sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium text-dark">Değişiklikleriniz kaydedildi ancak henüz yayında değil.</p>
            {publishError ? <p className="mt-1 text-sm text-rose-600">{publishError}</p> : null}
            {publishMessage ? <p className="mt-1 text-sm text-emerald-600">{publishMessage}</p> : null}
          </div>
          <Button onClick={handlePublish} disabled={isPublishing} className="shrink-0">
            {isPublishing ? "Yayınlanıyor..." : "Yayınla"}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

function summarizeSection(section: WebsiteSectionDTO): string {
  const config = section.config as unknown as Record<string, unknown>;
  if (typeof config.heading === "string" && config.heading) return config.heading;
  return "Başlık belirlenmedi";
}

function PageMetaModal({
  page,
  onClose,
  onSave,
  isSaving,
}: {
  page: WebsitePageMetaDTO | null;
  onClose: () => void;
  onSave: (input: { seoTitle: string | null; seoDescription: string | null }) => void;
  isSaving: boolean;
}) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");

  useEffect(() => {
    if (page) {
      setTitle(page.seoTitle ?? "");
      setDescription(page.seoDescription ?? "");
    }
  }, [page]);

  if (!page) return null;

  return (
    <Modal open={!!page} onClose={onClose} title={`${PAGE_LABELS_TR[page.pageType]} - SEO`}>
      <div className="space-y-4">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-dark">SEO Başlığı</label>
          <Input value={title} maxLength={70} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-dark">SEO Açıklaması</label>
          <Textarea value={description} maxLength={200} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={onClose}>
            Vazgeç
          </Button>
          <Button
            onClick={() => onSave({ seoTitle: title.trim() || null, seoDescription: description.trim() || null })}
            disabled={isSaving}
          >
            {isSaving ? "Kaydediliyor..." : "Kaydet"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-dark">{label}</label>
      {children}
    </div>
  );
}

function ImageUploadField({
  label,
  value,
  onChange,
  token,
}: {
  label: string;
  value: string | null;
  onChange: (url: string | null) => void;
  token: string;
}) {
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputId = `img-${label.replace(/\s+/g, "-")}`;

  async function handleFile(file: File) {
    setIsUploading(true);
    setError(null);
    try {
      const url = await apiClient.upload(file, token);
      onChange(url);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Görsel yüklenemedi.");
    } finally {
      setIsUploading(false);
    }
  }

  return (
    <Field label={label}>
      <div className="flex items-center gap-3">
        {value ? (
          <div className="relative">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={value} alt={label} className="h-16 w-16 rounded-lg border border-border object-cover" />
            <button
              type="button"
              onClick={() => onChange(null)}
              aria-label="Görseli kaldır"
              className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-dark/80 text-white hover:bg-dark"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        ) : (
          <label
            htmlFor={inputId}
            className="flex h-16 w-16 cursor-pointer items-center justify-center rounded-lg border border-dashed border-border bg-surface text-muted hover:border-brand/40"
          >
            <ImagePlus className="h-5 w-5" />
          </label>
        )}
        <input
          id={inputId}
          type="file"
          accept="image/*"
          className="hidden"
          disabled={isUploading}
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) handleFile(file);
          }}
        />
        {isUploading ? <span className="text-xs text-muted">Yükleniyor...</span> : null}
      </div>
      {error ? <p className="mt-1 text-xs text-rose-600">{error}</p> : null}
    </Field>
  );
}

function SectionConfigForm({
  type,
  config,
  onChange,
  tours,
  token,
}: {
  type: WebsiteSectionType;
  config: WebsiteSectionConfig;
  onChange: (config: WebsiteSectionConfig) => void;
  tours: TourDTO[];
  token: string;
}) {
  switch (type) {
    case "hero":
      return <HeroForm config={config as HeroSectionConfig} onChange={onChange} token={token} />;
    case "featured_tours":
      return <FeaturedToursForm config={config as FeaturedToursSectionConfig} onChange={onChange} tours={tours} />;
    case "categories":
    case "destinations":
    case "contact":
      return <HeadingOnlyForm config={config as CategoriesSectionConfig | DestinationsSectionConfig | ContactSectionConfig} onChange={onChange} />;
    case "promo":
      return <PromoForm config={config as PromoSectionConfig} onChange={onChange} token={token} />;
    case "about":
      return <AboutForm config={config as AboutSectionConfig} onChange={onChange} token={token} />;
    case "why_us":
      return <WhyUsForm config={config as WhyUsSectionConfig} onChange={onChange} />;
    case "stats":
      return <StatsForm config={config as StatsSectionConfig} onChange={onChange} />;
    case "gallery":
      return <GalleryForm config={config as GallerySectionConfig} onChange={onChange} token={token} />;
    case "faq":
      return <FaqForm config={config as FaqSectionConfig} onChange={onChange} />;
    case "whatsapp_cta":
      return <WhatsappCtaForm config={config as WhatsappCtaSectionConfig} onChange={onChange} />;
    case "custom_content":
      return <CustomContentForm config={config as CustomContentSectionConfig} onChange={onChange} token={token} />;
  }
}

function HeroForm({
  config,
  onChange,
  token,
}: {
  config: HeroSectionConfig;
  onChange: (config: HeroSectionConfig) => void;
  token: string;
}) {
  return (
    <div className="space-y-4">
      <Field label="Başlık">
        <Input value={config.heading} maxLength={120} onChange={(e) => onChange({ ...config, heading: e.target.value })} />
      </Field>
      <Field label="Alt Başlık">
        <Textarea value={config.subheading} maxLength={240} onChange={(e) => onChange({ ...config, subheading: e.target.value })} />
      </Field>
      <ImageUploadField label="Kapak Görseli" value={config.imageUrl} onChange={(url) => onChange({ ...config, imageUrl: url })} token={token} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Birincil Buton Metni">
          <Input value={config.primaryButtonLabel} maxLength={40} onChange={(e) => onChange({ ...config, primaryButtonLabel: e.target.value })} />
        </Field>
        <Field label="Birincil Buton Hedefi">
          <Input value={config.primaryButtonTarget} placeholder="/turlar" onChange={(e) => onChange({ ...config, primaryButtonTarget: e.target.value })} />
        </Field>
        <Field label="İkincil Buton Metni">
          <Input value={config.secondaryButtonLabel} maxLength={40} onChange={(e) => onChange({ ...config, secondaryButtonLabel: e.target.value })} />
        </Field>
        <Field label="İkincil Buton Hedefi">
          <Input value={config.secondaryButtonTarget} placeholder="/iletisim" onChange={(e) => onChange({ ...config, secondaryButtonTarget: e.target.value })} />
        </Field>
      </div>
      <label className="flex items-center gap-2 text-sm text-dark">
        <input type="checkbox" checked={config.showSearch} onChange={(e) => onChange({ ...config, showSearch: e.target.checked })} />
        Gezi noktası arama kutusunu göster
      </label>
    </div>
  );
}

function HeadingOnlyForm({
  config,
  onChange,
}: {
  config: { heading: string };
  onChange: (config: { heading: string }) => void;
}) {
  return (
    <Field label="Başlık">
      <Input value={config.heading} maxLength={120} onChange={(e) => onChange({ ...config, heading: e.target.value })} />
    </Field>
  );
}

function FeaturedToursForm({
  config,
  onChange,
  tours,
}: {
  config: FeaturedToursSectionConfig;
  onChange: (config: FeaturedToursSectionConfig) => void;
  tours: TourDTO[];
}) {
  function toggleTour(id: string) {
    const selected = config.tourIds.includes(id)
      ? config.tourIds.filter((t) => t !== id)
      : [...config.tourIds, id].slice(0, 12);
    onChange({ ...config, tourIds: selected });
  }

  return (
    <div className="space-y-4">
      <Field label="Başlık">
        <Input value={config.heading} maxLength={120} onChange={(e) => onChange({ ...config, heading: e.target.value })} />
      </Field>
      <Field label="Alt Başlık">
        <Textarea value={config.subheading} maxLength={240} onChange={(e) => onChange({ ...config, subheading: e.target.value })} />
      </Field>
      <Field label="Gösterilecek Tur Sayısı">
        <Input
          type="number"
          min={1}
          max={12}
          value={config.limit}
          onChange={(e) => onChange({ ...config, limit: Number(e.target.value) || 3 })}
        />
      </Field>
      <Field label="Öne Çıkarılacak Turlar (seçili değilse en yeni turlar gösterilir)">
        {tours.length === 0 ? (
          <p className="text-sm text-muted">Henüz tur eklenmedi.</p>
        ) : (
          <div className="max-h-48 space-y-1 overflow-y-auto rounded-lg border border-border p-2">
            {tours.map((tour) => (
              <label key={tour.id} className="flex items-center gap-2 rounded px-2 py-1.5 text-sm hover:bg-surface">
                <input type="checkbox" checked={config.tourIds.includes(tour.id)} onChange={() => toggleTour(tour.id)} />
                {tour.name}
              </label>
            ))}
          </div>
        )}
      </Field>
    </div>
  );
}

function PromoForm({
  config,
  onChange,
  token,
}: {
  config: PromoSectionConfig;
  onChange: (config: PromoSectionConfig) => void;
  token: string;
}) {
  return (
    <div className="space-y-4">
      <Field label="Başlık">
        <Input value={config.heading} maxLength={120} onChange={(e) => onChange({ ...config, heading: e.target.value })} />
      </Field>
      <Field label="Açıklama">
        <Textarea value={config.description} maxLength={300} onChange={(e) => onChange({ ...config, description: e.target.value })} />
      </Field>
      <ImageUploadField label="Görsel" value={config.imageUrl} onChange={(url) => onChange({ ...config, imageUrl: url })} token={token} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Buton Metni">
          <Input value={config.buttonLabel} maxLength={40} onChange={(e) => onChange({ ...config, buttonLabel: e.target.value })} />
        </Field>
        <Field label="Buton Hedefi">
          <Input value={config.buttonTarget} placeholder="/turlar" onChange={(e) => onChange({ ...config, buttonTarget: e.target.value })} />
        </Field>
      </div>
    </div>
  );
}

function AboutForm({
  config,
  onChange,
  token,
}: {
  config: AboutSectionConfig;
  onChange: (config: AboutSectionConfig) => void;
  token: string;
}) {
  return (
    <div className="space-y-4">
      <Field label="Başlık">
        <Input value={config.heading} maxLength={120} onChange={(e) => onChange({ ...config, heading: e.target.value })} />
      </Field>
      <Field label="Metin">
        <Textarea
          value={config.body}
          maxLength={2000}
          className="min-h-[160px]"
          onChange={(e) => onChange({ ...config, body: e.target.value })}
        />
      </Field>
      <ImageUploadField label="Görsel" value={config.imageUrl} onChange={(url) => onChange({ ...config, imageUrl: url })} token={token} />
    </div>
  );
}

function WhyUsForm({ config, onChange }: { config: WhyUsSectionConfig; onChange: (config: WhyUsSectionConfig) => void }) {
  return (
    <div className="space-y-4">
      <Field label="Başlık">
        <Input value={config.heading} maxLength={120} onChange={(e) => onChange({ ...config, heading: e.target.value })} />
      </Field>
      <RepeatableList
        items={config.items}
        emptyItem={{ title: "", description: "" }}
        onChange={(items) => onChange({ ...config, items })}
        max={12}
        renderItem={(item, update) => (
          <>
            <Input value={item.title} maxLength={60} placeholder="Başlık" onChange={(e) => update({ ...item, title: e.target.value })} />
            <Textarea value={item.description} maxLength={200} placeholder="Açıklama" onChange={(e) => update({ ...item, description: e.target.value })} />
          </>
        )}
      />
    </div>
  );
}

function StatsForm({ config, onChange }: { config: StatsSectionConfig; onChange: (config: StatsSectionConfig) => void }) {
  return (
    <div className="space-y-4">
      <Field label="Başlık">
        <Input value={config.heading} maxLength={120} onChange={(e) => onChange({ ...config, heading: e.target.value })} />
      </Field>
      <RepeatableList
        items={config.items}
        emptyItem={{ label: "", value: "" }}
        onChange={(items) => onChange({ ...config, items })}
        max={6}
        renderItem={(item, update) => (
          <>
            <Input value={item.value} maxLength={20} placeholder="Değer (örn: 1200+)" onChange={(e) => update({ ...item, value: e.target.value })} />
            <Input value={item.label} maxLength={60} placeholder="Etiket (örn: Mutlu Müşteri)" onChange={(e) => update({ ...item, label: e.target.value })} />
          </>
        )}
      />
    </div>
  );
}

function FaqForm({ config, onChange }: { config: FaqSectionConfig; onChange: (config: FaqSectionConfig) => void }) {
  return (
    <div className="space-y-4">
      <Field label="Başlık">
        <Input value={config.heading} maxLength={120} onChange={(e) => onChange({ ...config, heading: e.target.value })} />
      </Field>
      <RepeatableList
        items={config.items}
        emptyItem={{ question: "", answer: "" }}
        onChange={(items) => onChange({ ...config, items })}
        max={12}
        renderItem={(item, update) => (
          <>
            <Input value={item.question} maxLength={150} placeholder="Soru" onChange={(e) => update({ ...item, question: e.target.value })} />
            <Textarea value={item.answer} maxLength={600} placeholder="Cevap" onChange={(e) => update({ ...item, answer: e.target.value })} />
          </>
        )}
      />
    </div>
  );
}

function WhatsappCtaForm({
  config,
  onChange,
}: {
  config: WhatsappCtaSectionConfig;
  onChange: (config: WhatsappCtaSectionConfig) => void;
}) {
  return (
    <div className="space-y-4">
      <Field label="Başlık">
        <Input value={config.heading} maxLength={120} onChange={(e) => onChange({ ...config, heading: e.target.value })} />
      </Field>
      <Field label="Açıklama">
        <Textarea value={config.description} maxLength={240} onChange={(e) => onChange({ ...config, description: e.target.value })} />
      </Field>
    </div>
  );
}

function CustomContentForm({
  config,
  onChange,
  token,
}: {
  config: CustomContentSectionConfig;
  onChange: (config: CustomContentSectionConfig) => void;
  token: string;
}) {
  return (
    <div className="space-y-4">
      <Field label="Başlık">
        <Input value={config.heading} maxLength={120} onChange={(e) => onChange({ ...config, heading: e.target.value })} />
      </Field>
      <Field label="Metin">
        <Textarea
          value={config.body}
          maxLength={2000}
          className="min-h-[160px]"
          onChange={(e) => onChange({ ...config, body: e.target.value })}
        />
      </Field>
      <ImageUploadField label="Görsel" value={config.imageUrl} onChange={(url) => onChange({ ...config, imageUrl: url })} token={token} />
      <Field label="Görsel Konumu">
        <div className="flex gap-4">
          <label className="flex items-center gap-2 text-sm text-dark">
            <input type="radio" checked={config.imagePosition === "left"} onChange={() => onChange({ ...config, imagePosition: "left" })} />
            Sol
          </label>
          <label className="flex items-center gap-2 text-sm text-dark">
            <input type="radio" checked={config.imagePosition === "right"} onChange={() => onChange({ ...config, imagePosition: "right" })} />
            Sağ
          </label>
        </div>
      </Field>
    </div>
  );
}

function GalleryForm({
  config,
  onChange,
  token,
}: {
  config: GallerySectionConfig;
  onChange: (config: GallerySectionConfig) => void;
  token: string;
}) {
  const [isUploading, setIsUploading] = useState(false);

  async function handleAdd(file: File) {
    setIsUploading(true);
    try {
      const url = await apiClient.upload(file, token);
      onChange({ ...config, images: [...config.images, { url, alt: "" }].slice(0, 24) });
    } catch {
      // surfaced via the shared ImageUploadField pattern elsewhere; gallery keeps this best-effort/no-op on failure
    } finally {
      setIsUploading(false);
    }
  }

  return (
    <div className="space-y-4">
      <Field label="Başlık">
        <Input value={config.heading} maxLength={120} onChange={(e) => onChange({ ...config, heading: e.target.value })} />
      </Field>
      <Field label={`Görseller (${config.images.length}/24)`}>
        <div className="space-y-2">
          {config.images.map((image, index) => (
            <div key={`${image.url}-${index}`} className="flex items-center gap-3 rounded-lg border border-border p-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={image.url} alt={image.alt} className="h-12 w-12 rounded-md object-cover" />
              <Input
                value={image.alt}
                maxLength={150}
                placeholder="Alternatif metin"
                className="flex-1"
                onChange={(e) => {
                  const images = [...config.images];
                  images[index] = { ...image, alt: e.target.value };
                  onChange({ ...config, images });
                }}
              />
              <Button
                variant="ghost"
                size="icon"
                onClick={() => onChange({ ...config, images: config.images.filter((_, i) => i !== index) })}
              >
                <Trash2 className="h-4 w-4 text-rose-600" />
              </Button>
            </div>
          ))}
          {config.images.length < 24 ? (
            <label
              htmlFor="gallery-upload"
              className="flex h-16 cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-surface text-sm text-muted hover:border-brand/40"
            >
              <ImagePlus className="h-4 w-4" />
              {isUploading ? "Yükleniyor..." : "Görsel Ekle"}
            </label>
          ) : null}
          <input
            id="gallery-upload"
            type="file"
            accept="image/*"
            className="hidden"
            disabled={isUploading}
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) handleAdd(file);
            }}
          />
        </div>
      </Field>
    </div>
  );
}

function RepeatableList<T>({
  items,
  emptyItem,
  onChange,
  renderItem,
  max,
}: {
  items: T[];
  emptyItem: T;
  onChange: (items: T[]) => void;
  renderItem: (item: T, update: (item: T) => void) => React.ReactNode;
  max: number;
}) {
  return (
    <div className="space-y-3">
      {items.map((item, index) => (
        <div key={index} className="flex items-start gap-2 rounded-lg border border-border p-3">
          <div className="flex-1 space-y-2">
            {renderItem(item, (updated) => {
              const next = [...items];
              next[index] = updated;
              onChange(next);
            })}
          </div>
          <Button variant="ghost" size="icon" onClick={() => onChange(items.filter((_, i) => i !== index))}>
            <Trash2 className="h-4 w-4 text-rose-600" />
          </Button>
        </div>
      ))}
      {items.length < max ? (
        <Button variant="outline" size="sm" onClick={() => onChange([...items, emptyItem])}>
          <Plus className="h-4 w-4" />
          Ekle
        </Button>
      ) : null}
    </div>
  );
}
