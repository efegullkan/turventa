"use client";

import { useEffect } from "react";

/** The last line of defence: replaces the whole page when even the root layout fails,
 * so it carries its own <html> and plain styles (no Tailwind, no fonts, no components). */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="tr">
      <body style={{ margin: 0, fontFamily: "system-ui, -apple-system, Segoe UI, sans-serif", background: "#f8fafc", color: "#101828" }}>
        <div role="alert" style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "24px", textAlign: "center" }}>
          <h1 style={{ fontSize: 26, margin: 0 }}>Bir şeyler ters gitti</h1>
          <p style={{ maxWidth: 420, color: "#475467", lineHeight: 1.6 }}>Sayfa şu anda yüklenemedi. Lütfen tekrar deneyin; sorun sürerse biraz sonra yeniden ziyaret edin.</p>
          {error.digest ? <p style={{ fontSize: 12, color: "#98a2b3" }}>Hata kodu: {error.digest}</p> : null}
          <div style={{ display: "flex", gap: 12, marginTop: 16 }}>
            <button type="button" onClick={reset} style={{ background: "#4F6BFF", color: "#fff", border: 0, borderRadius: 6, padding: "10px 20px", fontSize: 14, cursor: "pointer" }}>
              Tekrar dene
            </button>
            {/* A plain link on purpose: a full reload is what recovers when the layout itself is broken. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/" style={{ border: "1px solid #d0d5dd", background: "#fff", color: "#101828", borderRadius: 6, padding: "10px 20px", fontSize: 14, textDecoration: "none" }}>
              Anasayfaya dön
            </a>
          </div>
        </div>
      </body>
    </html>
  );
}
