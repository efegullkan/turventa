"use client";

import { useRef, useState } from "react";
import { Check, ImagePlus, Sparkles, Wand2, X } from "lucide-react";
import { DEMO_CATEGORIES, getDemoCategoryInfo } from "@turventa/shared";
import type { DemoSiteDTO, DemoSiteInput, WebsiteDesignDirection } from "@turventa/shared";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { prepareLogo, suggestColorsFromLogo } from "@/lib/brand-assets";
import { DEMO_PALETTES } from "@/lib/demo/customization";
import { cn } from "@/lib/utils";

const DIRECTIONS: { id: WebsiteDesignDirection; name: string; text: string }[] = [
  { id: "modern_travel", name: "Modern Travel", text: "Ferah, temiz, güven veren" },
  { id: "premium_travel", name: "Premium Travel", text: "Editoryal, zarif, keskin hatlı" },
  { id: "adventure_discovery", name: "Adventure Discovery", text: "Enerjik, renkli, yuvarlak" },
];

function Field({ label, hint, children, className }: { label: string; hint?: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <label className="mb-1.5 block text-sm font-medium text-dark">{label}</label>
      {children}
      {hint ? <p className="mt-1 text-xs text-muted">{hint}</p> : null}
    </div>
  );
}

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <div>
      <label className="mb-1.5 block text-xs font-medium text-muted">{label}</label>
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={value}
          onChange={(event) => onChange(event.target.value.toUpperCase())}
          className="h-10 w-12 shrink-0 cursor-pointer rounded-md border border-border bg-white p-1"
          aria-label={label}
        />
        <Input
          value={value}
          onChange={(event) => onChange(event.target.value.toUpperCase())}
          maxLength={7}
          className="font-mono text-sm uppercase"
          aria-label={`${label} (hex)`}
        />
      </div>
    </div>
  );
}

/** A miniature of the storefront's header and hero in the chosen colours. */
function Preview({ name, logoUrl, primary, secondary, accent, tagline }: { name: string; logoUrl: string | null; primary: string; secondary: string; accent: string; tagline: string }) {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-white shadow-card">
      <div className="flex items-center justify-between gap-3 px-4 py-2.5">
        {logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logoUrl} alt="" className="h-7 w-auto max-w-[140px] object-contain" />
        ) : (
          <span className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-md text-sm font-semibold text-white" style={{ backgroundColor: primary }}>
              {name.trim().charAt(0).toUpperCase() || "?"}
            </span>
            <span className="truncate text-sm font-semibold text-dark">{name || "Acente adı"}</span>
          </span>
        )}
        <span className="hidden gap-3 text-[10px] font-medium text-muted sm:flex">
          <span>Turlar</span>
          <span>Kampanyalar</span>
          <span>İletişim</span>
        </span>
      </div>
      <div className="px-4 py-6" style={{ background: `linear-gradient(135deg, ${secondary} 0%, ${primary} 100%)` }}>
        <p className="max-w-[260px] text-sm font-bold leading-snug text-white">{tagline || "Hayalinizdeki tatili birlikte planlayalım"}</p>
        <span className="mt-3 inline-flex rounded-full px-3 py-1 text-[11px] font-bold text-dark" style={{ backgroundColor: accent }}>
          Turları keşfet
        </span>
      </div>
    </div>
  );
}

export interface DemoFormProps {
  initial?: DemoSiteDTO | null;
  submitLabel: string;
  busy: boolean;
  error: string | null;
  onSubmit: (input: DemoSiteInput) => void;
}

export function DemoForm({ initial, submitLabel, busy, error, onSubmit }: DemoFormProps) {
  const defaults = getDemoCategoryInfo(initial?.categoryId ?? "kultur-yurtici")!;
  const [name, setName] = useState(initial?.name ?? "");
  const [categoryId, setCategoryId] = useState(initial?.categoryId ?? defaults.id);
  const [tagline, setTagline] = useState(initial?.tagline ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [logoUrl, setLogoUrl] = useState<string | null>(initial?.logoUrl ?? null);
  const [phone, setPhone] = useState(initial?.phone ?? "");
  const [email, setEmail] = useState(initial?.email ?? "");
  const [city, setCity] = useState(initial?.city ?? "");
  const [address, setAddress] = useState(initial?.address ?? "");
  const [instagram, setInstagram] = useState(initial?.instagramUrl ?? "");
  const [facebook, setFacebook] = useState(initial?.facebookUrl ?? "");
  const [website, setWebsite] = useState(initial?.websiteUrl ?? "");
  const [primary, setPrimary] = useState(initial?.primaryColor ?? defaults.suggestedColors.primary);
  const [secondary, setSecondary] = useState(initial?.secondaryColor ?? defaults.suggestedColors.secondary);
  const [accent, setAccent] = useState(initial?.accentColor ?? defaults.suggestedColors.accent);
  const [direction, setDirection] = useState<WebsiteDesignDirection>(initial?.designDirection ?? defaults.suggestedDirection);
  const [note, setNote] = useState(initial?.note ?? "");
  // Colours picked by hand are never overwritten when the category changes.
  const [colorsTouched, setColorsTouched] = useState(Boolean(initial));
  const [logoError, setLogoError] = useState<string | null>(null);
  const [logoHint, setLogoHint] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  function pickCategory(id: string) {
    setCategoryId(id);
    if (!colorsTouched) {
      const info = getDemoCategoryInfo(id)!;
      setPrimary(info.suggestedColors.primary);
      setSecondary(info.suggestedColors.secondary);
      setAccent(info.suggestedColors.accent);
      setDirection(info.suggestedDirection);
    }
  }

  function setColors(next: { primary: string; secondary: string; accent: string }) {
    setColorsTouched(true);
    setPrimary(next.primary);
    setSecondary(next.secondary);
    setAccent(next.accent);
  }

  async function handleLogo(file: File | undefined) {
    if (!file) return;
    setLogoError(null);
    setLogoHint(null);
    try {
      const dataUrl = await prepareLogo(file);
      setLogoUrl(dataUrl);
      const suggested = await suggestColorsFromLogo(dataUrl).catch(() => null);
      if (suggested && !colorsTouched) {
        setColors(suggested);
        setLogoHint("Logonuzdan renk paleti önerildi; aşağıdan değiştirebilirsiniz.");
      }
    } catch (err) {
      setLogoError(err instanceof Error ? err.message : "Logo yüklenemedi.");
    } finally {
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  async function suggestFromLogo() {
    if (!logoUrl) return;
    const suggested = await suggestColorsFromLogo(logoUrl).catch(() => null);
    if (suggested) {
      setColors(suggested);
      setLogoHint("Logonuzdan renk paleti önerildi.");
    } else {
      setLogoHint("Bu logoda belirgin bir renk bulunamadı (gri/beyaz tonlar); renkleri elle seçin.");
    }
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit({
      name,
      categoryId,
      tagline: tagline || null,
      description: description || null,
      logoUrl,
      phone: phone || null,
      email: email || null,
      city: city || null,
      address: address || null,
      instagram: instagram || null,
      facebook: facebook || null,
      website: website || null,
      primaryColor: primary,
      secondaryColor: secondary,
      accentColor: accent,
      designDirection: direction,
      note: note || null,
    });
  }

  const selectedCategory = getDemoCategoryInfo(categoryId);

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Firma bilgileri</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <Field label="Firma adı *" className="sm:col-span-2">
                <Input required value={name} onChange={(event) => setName(event.target.value)} placeholder="Örnek Seyahat Acentesi" maxLength={120} />
              </Field>
              <Field label="Slogan" hint="Ana sayfanın büyük başlığının altında görünür. Boşsa kategoriye uygun bir cümle kullanılır." className="sm:col-span-2">
                <Input value={tagline} onChange={(event) => setTagline(event.target.value)} placeholder="Anadolu'yu keşfetmenin en rahat yolu" maxLength={200} />
              </Field>
              <Field label="Hakkında" hint="Boş bırakırsanız kategoriye uygun profesyonel bir tanıtım metni yazılır." className="sm:col-span-2">
                <Textarea value={description} onChange={(event) => setDescription(event.target.value)} rows={4} maxLength={2000} placeholder="Firmanın kısa tanıtımı..." />
              </Field>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Kategori</CardTitle>
              <p className="text-sm text-muted">Demoda hangi turlar, blog yazıları ve fotoğraflar çıkacağını belirler. Her kategori hazır turlar, programlar ve yazılarla dolu gelir. Fotoğraflar Wikimedia Commons&apos;ta özgür lisanslıdır; fotoğrafçı ve lisans bilgisi demo sitesinin altında “Fotoğraf kaynakları” bağlantısıyla otomatik gösterilir.</p>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3 sm:grid-cols-2">
                {DEMO_CATEGORIES.map((category) => {
                  const active = category.id === categoryId;
                  return (
                    <button
                      key={category.id}
                      type="button"
                      onClick={() => pickCategory(category.id)}
                      aria-pressed={active}
                      className={cn(
                        "relative flex flex-col rounded-xl border p-4 text-left transition-all",
                        active ? "border-brand bg-brand/5 shadow-lifted" : "border-border bg-white hover:border-brand/40"
                      )}
                    >
                      {active ? (
                        <span className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full bg-brand text-white">
                          <Check className="h-3 w-3" />
                        </span>
                      ) : null}
                      <span className="flex items-center gap-2 pr-6">
                        <span className="flex shrink-0 -space-x-1">
                          {[category.suggestedColors.primary, category.suggestedColors.secondary, category.suggestedColors.accent].map((color) => (
                            <span key={color} className="h-3.5 w-3.5 rounded-full border border-white" style={{ backgroundColor: color }} />
                          ))}
                        </span>
                        <span className="text-sm font-bold text-dark">{category.name}</span>
                      </span>
                      <span className="mt-1.5 text-xs text-muted">{category.description}</span>
                      <span className="mt-2 text-[11px] leading-snug text-muted/80">{category.includes}</span>
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Logo</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex gap-2">
                  <div className="flex h-20 w-36 items-center justify-center rounded-lg border border-border bg-white p-2">
                    {logoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={logoUrl} alt="Logo önizleme" className="max-h-full max-w-full object-contain" />
                    ) : (
                      <ImagePlus className="h-6 w-6 text-muted/50" />
                    )}
                  </div>
                  <div className="flex h-20 w-36 items-center justify-center rounded-lg border border-border bg-[#101828] p-2">
                    {logoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={logoUrl} alt="Koyu zeminde logo önizleme" className="max-h-full max-w-full object-contain" />
                    ) : (
                      <ImagePlus className="h-6 w-6 text-white/30" />
                    )}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <input ref={fileInput} type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="sr-only" id="demo-logo" onChange={(event) => void handleLogo(event.target.files?.[0])} />
                  <Button type="button" variant="outline" size="sm" onClick={() => fileInput.current?.click()}>
                    <ImagePlus className="h-4 w-4" />
                    {logoUrl ? "Logoyu değiştir" : "Logo yükle"}
                  </Button>
                  {logoUrl ? (
                    <>
                      <Button type="button" variant="outline" size="sm" onClick={() => void suggestFromLogo()}>
                        <Wand2 className="h-4 w-4" />
                        Logodan renk öner
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setLogoUrl(null);
                          setLogoHint(null);
                        }}
                      >
                        <X className="h-4 w-4" />
                        Kaldır
                      </Button>
                    </>
                  ) : null}
                </div>
              </div>
              <p className="text-xs text-muted">PNG, JPG, WebP veya SVG. Şeffaf arka planlı PNG/SVG en iyi sonucu verir. Yüklenen görsel otomatik küçültülür. Logo yoksa firma adı yazılı logo olarak gösterilir.</p>
              {logoHint ? <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-700"><Sparkles className="h-3.5 w-3.5" />{logoHint}</p> : null}
              {logoError ? <p className="text-xs text-rose-600">{logoError}</p> : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>İletişim ve sosyal medya</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <Field label="Telefon / WhatsApp" hint="Sitedeki ara ve WhatsApp düğmeleri bu numarayı kullanır.">
                <Input value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="0532 000 00 00" inputMode="tel" maxLength={40} />
              </Field>
              <Field label="E-posta">
                <Input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="info@firma.com" maxLength={160} />
              </Field>
              <Field label="Şehir">
                <Input value={city} onChange={(event) => setCity(event.target.value)} placeholder="İstanbul" maxLength={80} />
              </Field>
              <Field label="Adres">
                <Input value={address} onChange={(event) => setAddress(event.target.value)} placeholder="Mahalle, cadde, no" maxLength={255} />
              </Field>
              <Field label="Instagram" hint="Kullanıcı adı veya bağlantı: @firma">
                <Input value={instagram} onChange={(event) => setInstagram(event.target.value)} placeholder="@firmaadi" maxLength={255} />
              </Field>
              <Field label="Facebook">
                <Input value={facebook} onChange={(event) => setFacebook(event.target.value)} placeholder="facebook.com/firmaadi" maxLength={255} />
              </Field>
              <Field label="Web sitesi" className="sm:col-span-2">
                <Input value={website} onChange={(event) => setWebsite(event.target.value)} placeholder="www.firma.com" maxLength={255} />
              </Field>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Renkler ve tasarım</CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <div>
                <p className="mb-2 text-xs font-bold uppercase tracking-wide text-muted">Hazır paletler</p>
                <div className="flex flex-wrap gap-2">
                  {[...DEMO_PALETTES.map((palette) => ({ id: palette.id, name: palette.name, primary: palette.primary, secondary: palette.secondary, accent: palette.accent }))].map((palette) => {
                    const active = palette.primary.toUpperCase() === primary.toUpperCase() && palette.secondary.toUpperCase() === secondary.toUpperCase();
                    return (
                      <button
                        key={palette.id}
                        type="button"
                        title={palette.name}
                        aria-label={palette.name}
                        aria-pressed={active}
                        onClick={() => setColors(palette)}
                        className={cn("relative h-10 w-14 overflow-hidden rounded-xl border-2 transition-transform hover:scale-105", active ? "border-dark" : "border-transparent")}
                        style={{ background: `linear-gradient(135deg, ${palette.primary} 55%, ${palette.secondary} 55%)` }}
                      >
                        {active ? <Check className="absolute inset-0 m-auto h-4 w-4 text-white drop-shadow" /> : null}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <ColorField label="Ana renk" value={primary} onChange={(value) => { setColorsTouched(true); setPrimary(value); }} />
                <ColorField label="İkincil (koyu) renk" value={secondary} onChange={(value) => { setColorsTouched(true); setSecondary(value); }} />
                <ColorField label="Vurgu rengi" value={accent} onChange={(value) => { setColorsTouched(true); setAccent(value); }} />
              </div>
              <div>
                <p className="mb-2 text-xs font-bold uppercase tracking-wide text-muted">Tasarım yönü</p>
                <div className="grid gap-2 sm:grid-cols-3">
                  {DIRECTIONS.map((item) => {
                    const active = item.id === direction;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setDirection(item.id)}
                        aria-pressed={active}
                        className={cn("rounded-xl border px-3 py-2.5 text-left transition-all", active ? "border-brand bg-brand/5 shadow-subtle" : "border-border hover:border-brand/40")}
                      >
                        <span className="block text-sm font-bold text-dark">{item.name}</span>
                        <span className="block text-xs text-muted">{item.text}</span>
                      </button>
                    );
                  })}
                </div>
                <p className="mt-2 text-xs text-muted">Müşteri demo sitesindeki &ldquo;Siteyi özelleştir&rdquo; panelinden yönü, paleti ve köşe stilini kendisi de değiştirebilir.</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Dahili not</CardTitle>
              <p className="text-sm text-muted">Yalnızca siz görürsünüz: görüştüğünüz kişi, söz verilenler, takip tarihi…</p>
            </CardHeader>
            <CardContent>
              <Textarea value={note} onChange={(event) => setNote(event.target.value)} rows={3} maxLength={2000} placeholder="Örn. Ahmet Bey ile görüşüldü, cuma günü dönüş yapılacak." />
            </CardContent>
          </Card>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
          <p className="text-xs font-bold uppercase tracking-wide text-muted">Canlı önizleme</p>
          <Preview name={name} logoUrl={logoUrl} primary={primary} secondary={secondary} accent={accent} tagline={tagline} />
          <div className="rounded-xl border border-border bg-surface p-4 text-sm">
            <p className="font-semibold text-dark">{selectedCategory?.name}</p>
            <p className="mt-1 text-xs leading-relaxed text-muted">{selectedCategory?.includes}</p>
            <p className="mt-3 text-xs text-muted">Demo, bu kategorinin hazır turları, programları, blog yazıları, kampanyaları ve fotoğraflarıyla açılır.</p>
          </div>
          {error ? <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p> : null}
          <Button type="submit" className="w-full" disabled={busy || name.trim().length < 2}>
            {busy ? "Kaydediliyor..." : submitLabel}
          </Button>
        </aside>
      </div>
    </form>
  );
}
