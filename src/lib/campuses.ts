import "server-only";
import campusData from "@/data/campuses.json";

export type Campus = { code: string; name: string; province: string; domain?: string };

const campuses: Campus[] = campusData;
const byCode = new Map(campuses.map((campus) => [campus.code, campus]));

function key(value: string) {
  return value.normalize("NFKC").trim().replace(/\s+/g, " ").toLocaleLowerCase("id-ID");
}

function compact(value: string) {
  return key(value).replace(/[^a-z0-9]/g, "");
}

const expandedPrefixes: Record<string, string> = {
  uin: "universitas islam negeri",
  iain: "institut agama islam negeri",
  stain: "sekolah tinggi agama islam negeri",
  univ: "universitas",
};

function searchTerms(value: string) {
  const words = key(value).split(/\s+/);
  const query = compact(value);
  const expanded = expandedPrefixes[words[0]] ? compact(expandedPrefixes[words[0]] + " " + words.slice(1).join(" ")) : "";
  return { query, expanded };
}

const byName = new Map<string, Campus | null>();
const genericDomainParts = new Set(["www", "web", "ac", "sch", "edu", "id", "com", "org", "net", "go"]);
const searchIndex = new Map<string, { name: string; acronym: string; aliases: string[] }>();
for (const campus of campuses) {
  const name = key(campus.name);
  byName.set(name, byName.has(name) ? null : campus);
  searchIndex.set(campus.code, {
    name: compact(name),
    acronym: name.split(/\s+/).map((word) => word[0]).join(""),
    aliases: (campus.domain ?? "").split(".").filter((part) => part.length > 1 && !genericDomainParts.has(part)).map(compact),
  });
}

export function campusByCode(code?: string | null) {
  return code ? byCode.get(code) : undefined;
}

/** Legacy free-text names count only when they uniquely match an official campus. */
export function resolveCampus(code?: string | null, name?: string | null) {
  return campusByCode(code) ?? (name ? byName.get(key(name)) ?? undefined : undefined);
}

function matchPriority(campus: Campus, terms: ReturnType<typeof searchTerms>) {
  const { query, expanded } = terms;
  if (query.length < 2) return -1;
  const meta = searchIndex.get(campus.code);
  if (!meta) return -1;
  if (meta.aliases.includes(query)) return 0;
  if (campus.code === query || meta.acronym === query) return 1;
  if (meta.name.startsWith(query) || (expanded && meta.name.startsWith(expanded))) return 2;
  if (meta.aliases.some((alias) => alias.startsWith(query))) return 3;
  if (meta.name.includes(query) || (expanded && meta.name.includes(expanded))) return 4;
  if (meta.acronym.startsWith(query) || campus.code.startsWith(query)) return 5;
  return -1;
}

/** Nama pendek kampus untuk tempat sempit: "UIN Jakarta", "UI", "ITB"; selain itu nama lengkap. */
export function campusShortName(campus: Campus) {
  const islamic = campus.name.match(/^(Universitas Islam Negeri|Institut Agama Islam Negeri|Sekolah Tinggi Agama Islam Negeri) (.+)$/i);
  if (islamic) return ({ "Universitas Islam Negeri": "UIN", "Institut Agama Islam Negeri": "IAIN", "Sekolah Tinggi Agama Islam Negeri": "STAIN" }[islamic[1]] ?? islamic[1]) + " " + islamic[2];
  const domainLabel = campus.domain?.replace(/^www\./i, "").split(".")[0];
  return domainLabel && /^[a-z]{2,5}$/i.test(domainLabel) ? domainLabel.toUpperCase() : campus.name;
}

export function matchesCampus(campus: Campus, value: string) {
  return !value.trim() || matchPriority(campus, searchTerms(value)) >= 0;
}

export function searchCampuses(value: string, limit = 15) {
  const terms = searchTerms(value.slice(0, 100));
  if (terms.query.length < 2) return [];
  const matches: { campus: Campus; priority: number }[] = [];
  for (const campus of campuses) {
    const priority = matchPriority(campus, terms);
    if (priority >= 0) matches.push({ campus, priority });
  }
  return matches.sort((a, b) => a.priority - b.priority || a.campus.name.localeCompare(b.campus.name, "id")).slice(0, limit).map(({ campus }) => campus);
}
