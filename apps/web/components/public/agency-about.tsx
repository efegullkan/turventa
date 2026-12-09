import type { AboutSectionConfig, AgencyDTO, TourDTO, WebsiteTheme } from "@turventa/shared";
import { sectionSpacing } from "@/lib/website-theme";

interface AgencyAboutProps {
  agency: AgencyDTO;
  tours?: TourDTO[];
  config?: AboutSectionConfig;
  theme?: WebsiteTheme;
}

const EMPTY_ABOUT_CONFIG: AboutSectionConfig = { heading: "", body: "", imageUrl: null };

export function AgencyAbout({ agency, tours = [], config = EMPTY_ABOUT_CONFIG, theme }: AgencyAboutProps) {
  const tourImages = Array.from(new Set(tours.map((tour) => tour.coverImageUrl).filter(Boolean))).slice(
    0,
    2
  ) as string[];
  const images = config.imageUrl ? [config.imageUrl, ...tourImages].slice(0, 2) : tourImages;
  const destinationCount = new Set(tours.map((tour) => tour.location)).size;
  const direction = theme?.designDirection ?? "modern_travel";

  if (direction === "premium_travel") {
    return (
      <section className={theme ? sectionSpacing(theme) : "py-16 sm:py-24"}>
        <div className="container grid grid-cols-1 items-center gap-14 lg:grid-cols-2 lg:gap-20">
          <div>
            <span className="text-xs font-semibold uppercase tracking-[0.2em]" style={{ color: "var(--agency-primary)" }}>
              Hakkımızda
            </span>
            <h2 className="mt-4 font-display text-3xl italic leading-tight tracking-tight sm:text-4xl" style={{ color: "var(--agency-secondary)" }}>
              {config.heading || agency.name}
            </h2>
            <p className="mt-6 whitespace-pre-line text-base leading-relaxed text-muted">
              {config.body || agency.description || "Acente hakkında bilgi yakında eklenecektir."}
            </p>

            {tours.length > 0 ? (
              <div className="mt-10 flex gap-10 border-t border-dark/10 pt-6">
                <div>
                  <p className="font-display text-2xl italic" style={{ color: "var(--agency-primary)" }}>
                    {tours.length}+
                  </p>
                  <p className="mt-1 text-xs uppercase tracking-[0.15em] text-muted">Hazır Tur Rotası</p>
                </div>
                <div>
                  <p className="font-display text-2xl italic" style={{ color: "var(--agency-primary)" }}>
                    {destinationCount}+
                  </p>
                  <p className="mt-1 text-xs uppercase tracking-[0.15em] text-muted">Gezi Noktası</p>
                </div>
              </div>
            ) : null}
          </div>

          {images[0] ? (
            <div className="aspect-[4/5] max-h-[620px] w-full overflow-hidden lg:aspect-[5/4]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={images[0]} alt={agency.name} className="h-full w-full object-cover" />
            </div>
          ) : null}
        </div>
      </section>
    );
  }

  if (direction === "adventure_discovery") {
    return (
      <section className={theme ? sectionSpacing(theme) : "py-16 sm:py-24"}>
        <div className="container grid grid-cols-1 items-center gap-12 lg:grid-cols-2 lg:gap-16">
          <div className={images.length > 0 ? "order-2 lg:order-1" : undefined}>
            <span className="text-xs font-bold uppercase tracking-wider" style={{ color: "var(--agency-primary)" }}>
              Hakkımızda
            </span>
            <h2 className="mt-3 text-2xl font-extrabold uppercase tracking-tight sm:text-3xl" style={{ color: "var(--agency-secondary)" }}>
              {config.heading || agency.name}
            </h2>
            <p className="mt-5 whitespace-pre-line text-base leading-relaxed text-muted">
              {config.body || agency.description || "Acente hakkında bilgi yakında eklenecektir."}
            </p>

            {tours.length > 0 ? (
              <div className="mt-8 flex flex-wrap gap-4">
                <div
                  className="rounded-2xl px-5 py-3 text-white"
                  style={{ backgroundColor: "var(--agency-primary)" }}
                >
                  <p className="text-2xl font-extrabold">{tours.length}+</p>
                  <p className="text-xs font-bold uppercase tracking-wide opacity-90">Hazır Tur Rotası</p>
                </div>
                <div
                  className="rounded-2xl border-2 px-5 py-3"
                  style={{ borderColor: "color-mix(in srgb, var(--agency-primary) 30%, white)" }}
                >
                  <p className="text-2xl font-extrabold" style={{ color: "var(--agency-primary)" }}>
                    {destinationCount}+
                  </p>
                  <p className="text-xs font-bold uppercase tracking-wide text-muted">Gezi Noktası</p>
                </div>
              </div>
            ) : null}
          </div>

          {images.length > 0 ? (
            <div className="relative order-1 mx-auto w-full max-w-sm lg:order-2 lg:max-w-none">
              <div className="relative aspect-[4/3]">
                {images[1] ? (
                  <div
                    className="absolute inset-0 translate-x-4 translate-y-4 overflow-hidden border-2 bg-white"
                    style={{ borderColor: "var(--agency-primary)", borderRadius: "var(--radius-card)" }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={images[1]} alt="" className="h-full w-full object-cover" />
                  </div>
                ) : null}
                <div
                  className="absolute inset-0 overflow-hidden border-2 bg-white shadow-lifted"
                  style={{ borderColor: "var(--agency-primary)", borderRadius: "var(--radius-card)" }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={images[0]} alt={agency.name} className="h-full w-full object-cover" />
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </section>
    );
  }

  // modern_travel (default) — image and copy side by side; the photo is a
  // clean large frame with the agency's real numbers floating on it.
  return (
    <section className={theme ? sectionSpacing(theme) : "py-16 sm:py-24"}>
      <div className="container grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-16">
        {images.length > 0 ? (
          <div className="relative lg:col-span-6">
            <div
              aria-hidden
              className="absolute -bottom-4 -left-4 hidden h-2/3 w-2/3 rounded-3xl sm:block"
              style={{ backgroundColor: "color-mix(in srgb, var(--agency-primary) 14%, white)" }}
            />
            <div className="relative aspect-[5/4] overflow-hidden shadow-lifted-lg" style={{ borderRadius: "var(--radius-card)" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={images[0]} alt={agency.name} className="h-full w-full object-cover" />
            </div>
            {images[1] ? (
              <div
                className="absolute -bottom-8 -right-3 hidden aspect-[4/3] w-2/5 overflow-hidden border-4 border-white shadow-lifted-lg sm:block lg:-right-8"
                style={{ borderRadius: "var(--radius-card)" }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={images[1]} alt="" className="h-full w-full object-cover" />
              </div>
            ) : null}
          </div>
        ) : null}

        <div className={images.length > 0 ? "lg:col-span-6" : "lg:col-span-12 lg:max-w-3xl"}>
          <span className="text-sm font-semibold uppercase tracking-[0.16em]" style={{ color: "var(--agency-primary)" }}>
            Hakkımızda
          </span>
          <h2
            className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl"
            style={{ fontFamily: "var(--font-heading-active)", color: "var(--agency-secondary)" }}
          >
            {config.heading || agency.name}
          </h2>
          <p className="mt-6 whitespace-pre-line text-base leading-relaxed text-muted sm:text-lg sm:leading-8">
            {config.body || agency.description || "Acente hakkında bilgi yakında eklenecektir."}
          </p>

          {tours.length > 0 ? (
            <div className="mt-10 grid max-w-md grid-cols-2 gap-4">
              <div className="rounded-2xl border border-border bg-white p-5 shadow-subtle">
                <p className="font-display text-4xl font-semibold" style={{ color: "var(--agency-primary)" }}>
                  {tours.length}+
                </p>
                <p className="mt-1 text-sm text-muted">Hazır Tur Rotası</p>
              </div>
              <div className="rounded-2xl border border-border bg-white p-5 shadow-subtle">
                <p className="font-display text-4xl font-semibold" style={{ color: "var(--agency-primary)" }}>
                  {destinationCount}+
                </p>
                <p className="mt-1 text-sm text-muted">Gezi Noktası</p>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
