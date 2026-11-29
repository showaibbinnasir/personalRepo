import type { Project } from "./types";

/**
 * Readable project URLs (/projects/tactiva-os) generated from titles.
 * The short name before a colon or dash is used when there is one
 * ("Tactiva OS: a touchscreen…" → "tactiva-os"). Old /projects/<id> links
 * still work and redirect to the readable URL.
 */

export function slugify(text: string, max = 60) {
  const s = text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (s.length <= max) return s;
  const cut = s.slice(0, max + 1);
  return cut.slice(0, cut.lastIndexOf("-") > 20 ? cut.lastIndexOf("-") : max).replace(/-+$/, "");
}

function baseSlug(p: Pick<Project, "id" | "title">) {
  const short = p.title.split(/\s*[:|–—]\s+|\s+-\s+/)[0];
  return slugify(short && short.length >= 3 ? short : p.title) || p.id;
}

/** Map of project id → unique slug (duplicate titles get -2, -3…). */
export function projectSlugs(projects: Pick<Project, "id" | "title">[]) {
  const used = new Map<string, number>();
  const out = new Map<string, string>();
  // Sorted by id so suffixes never depend on display order.
  for (const p of [...projects].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))) {
    const base = baseSlug(p);
    const n = (used.get(base) || 0) + 1;
    used.set(base, n);
    out.set(p.id, n === 1 ? base : `${base}-${n}`);
  }
  return out;
}

export function projectPath(projects: Pick<Project, "id" | "title">[], p: Pick<Project, "id" | "title">) {
  return `/projects/${projectSlugs(projects).get(p.id) || encodeURIComponent(p.id)}`;
}

/** Find a project by readable slug or by its original id. */
export function findProject<T extends Pick<Project, "id" | "title" | "visible">>(projects: T[], param: string) {
  const key = decodeURIComponent(param);
  const visible = projects.filter(p => p.visible !== false);
  const slugs = projectSlugs(visible);
  const bySlug = visible.find(p => slugs.get(p.id) === key);
  const project = bySlug || visible.find(p => p.id === key) || null;
  return { project, slug: project ? slugs.get(project.id)! : "", isCanonical: !!bySlug };
}
