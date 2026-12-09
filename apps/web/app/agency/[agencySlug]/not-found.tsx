import Link from "next/link";
import { Compass } from "lucide-react";

export default function AgencyNotFound() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center bg-surface px-4 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-brand/10 text-brand">
        <Compass className="h-7 w-7" />
      </div>
      <h1 className="mt-6 font-display text-2xl font-semibold tracking-tight text-dark sm:text-3xl">
        Aradığınız sayfa bulunamadı
      </h1>
      <p className="mt-3 max-w-md text-sm text-muted sm:text-base">
        Bu sayfa kaldırılmış ya da hiç var olmamış olabilir. Lütfen adresi kontrol edin.
      </p>
      <Link
        href="/"
        className="mt-8 inline-flex items-center justify-center rounded-md bg-brand px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-brand/90"
      >
        Turventa&apos;ya Dön
      </Link>
    </div>
  );
}
