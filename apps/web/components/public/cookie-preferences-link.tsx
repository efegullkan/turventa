"use client";

import { openConsentPreferences } from "@/lib/consent";

/** Footer link that brings the cookie banner back so the choice can be changed. */
export function CookiePreferencesLink({ className }: { className?: string }) {
  return (
    <button type="button" onClick={openConsentPreferences} className={className}>
      Çerez tercihleri
    </button>
  );
}
