/**
 * Offres de Rugby Australia (rugby.com.au/more/jobs).
 *
 * C'est là que le comité d'organisation de la Coupe du monde de rugby 2027
 * (LOC) publie ses postes, titrés « … (Men's RWC 2027) ». La page est servie
 * en HTML simple, lisible sans navigateur. Elle ne donne que le titre et le
 * lien : ni lieu, ni date de clôture. Les postes du LOC sont pour la plupart à
 * Sydney, d'où une cible sans filtre géographique.
 *
 * Seuls les postes qui concernent la Coupe du monde sont gardés : la page
 * mêle aussi les offres des franchises (Brumbies, Waratahs…).
 */

import type { JobPosting } from "./types";

export interface RugbyAuConfig {
  /** Page de liste des offres. */
  listUrl: string;
  /** Un titre doit contenir l'un de ces termes (insensible à la casse). */
  titleMustContain: string[];
}

const ORIGIN = "https://www.rugby.com.au";

function decodeEntities(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&#x27;|&#39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

export function rugbyAuSourceId(): string {
  return "rugby-au:jobs";
}

export function parseRugbyAuJobs(cfg: RugbyAuConfig, html: string): JobPosting[] {
  if (!/Current Vacancies/i.test(html)) {
    // La page a changé de forme : mieux vaut une erreur qu'une source muette.
    throw new Error("Page Rugby Australia inattendue : « Current Vacancies » absent");
  }
  // Ne lire que la section des offres, pas le menu du site.
  const section = html.slice(html.search(/Current Vacancies/i));

  const needles = cfg.titleMustContain.map((n) => n.toLowerCase());
  const seen = new Set<string>();
  const jobs: JobPosting[] = [];

  const re = /<a\b[^>]*href="([^"]*jobs[^"]*)"[^>]*>([\s\S]*?)<\/a>/gi;
  for (const m of section.matchAll(re)) {
    const title = decodeEntities(m[2].replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
    if (!title) continue;
    const lower = title.toLowerCase();
    if (!needles.some((n) => lower.includes(n))) continue;

    const path = decodeEntities(m[1]).trim();
    const url = path.startsWith("http") ? path : `${ORIGIN}${path.startsWith("/") ? "" : "/"}${path}`;
    const slug = url.split("/jobs").pop()!.replace(/^[/-]+/, "").toLowerCase();
    const id = `rugby-au:${slug}`;
    if (seen.has(id)) continue;
    seen.add(id);

    jobs.push({
      id,
      source: rugbyAuSourceId(),
      employer: "Rugby World Cup 2027 (LOC) / Rugby Australia",
      title,
      location: "Australie (voir l'annonce, souvent Sydney)",
      url,
    });
  }
  return jobs;
}

export async function fetchRugbyAuJobs(cfg: RugbyAuConfig): Promise<JobPosting[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20_000);
  try {
    const res = await fetch(cfg.listUrl, {
      headers: { Accept: "text/html", "User-Agent": "Mozilla/5.0 (veille emploi)" },
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`Rugby Australia a répondu ${res.status}`);
    return parseRugbyAuJobs(cfg, await res.text());
  } finally {
    clearTimeout(timer);
  }
}
