/** Photograph attribution for the demo sites, the dashboard demo and the credits pages.
 * Every photo comes from Wikimedia Commons under a free license; the license text asks
 * for the author's name, the license and a link to it, so every credit carries all three. */

export interface RawImageCredit {
  title: string;
  author: string;
  license: string;
  source: string;
}

export interface ImageCredit extends RawImageCredit {
  /** Address of the license text (the "deed") the photo is published under. */
  licenseUrl: string;
}

const CC_PATTERN = /^CC BY(-SA)? (\d\.\d)$/;

/** The page that states the terms of a license, as named by Commons. Falls back to the photo's own Commons page. */
export function licenseUrlFor(license: string, source: string): string {
  const cc = CC_PATTERN.exec(license.trim());
  if (cc) return `https://creativecommons.org/licenses/by${cc[1] ? "-sa" : ""}/${cc[2]}/`;
  if (license.trim() === "CC0") return "https://creativecommons.org/publicdomain/zero/1.0/";
  if (license.trim() === "FAL") return "https://artlibre.org/licence/lal/en/";
  return source;
}

const MAX_AUTHOR_LENGTH = 80;

/** Some Commons author fields hold a whole paragraph of the photographer's requests. Keep just the name. */
export function cleanAuthor(author: string): string {
  let name = author.replace(/\s+/g, " ").trim();
  const taken = /^this photo(?:graph)? was taken by (.+?)(?:\.\s|\.$|$)/i.exec(name);
  if (taken) name = taken[1].trim();
  name = name.replace(/^Flickr user:\s*/i, "").replace(/\s*https?:\/\/\S+/g, "").trim();
  if (name.length > MAX_AUTHOR_LENGTH) name = `${name.slice(0, MAX_AUTHOR_LENGTH - 1).trimEnd()}…`;
  return name || "Wikimedia Commons katkıcısı";
}

export function decorateCredit(raw: RawImageCredit): ImageCredit {
  return { ...raw, author: cleanAuthor(raw.author), licenseUrl: licenseUrlFor(raw.license, raw.source) };
}
