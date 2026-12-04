import type { CoAuthor } from "@/lib/types";

/** Clean list of named co-authors (blank rows from the CMS are skipped). */
export function cleanCoAuthors(list?: CoAuthor[]) {
  return (list || []).filter(p => p?.name?.trim());
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(w => w[0]?.toUpperCase())
    .join("");

const safeUrl = (url?: string) => (url && /^https?:\/\//i.test(url) ? url : url && /^[\w.-]+\.[a-z]{2,}/i.test(url) ? `https://${url}` : "");

/** "Built with" section: one card per co-author. */
export default function CoAuthors({ people }: { people: CoAuthor[] }) {
  if (!people.length) return null;
  return (
    <section className="project-team" aria-labelledby="project-team-heading">
      <div className="project-specs-head">
        <span id="project-team-heading">{"// Built with"}</span>
        <span>{people.length} {people.length === 1 ? "co-author" : "co-authors"}</span>
      </div>
      <ul className="team-grid">
        {people.map((p, i) => {
          const href = safeUrl(p.url);
          const body = (
            <>
              <span className="team-avatar" aria-hidden="true">
                {p.imageUrl ? <img src={p.imageUrl} alt="" loading="lazy" /> : <span>{initials(p.name)}</span>}
              </span>
              <span className="team-text">
                <strong>{p.name}</strong>
                {p.designation && <span className="team-role">{p.designation}</span>}
                {p.workplace && (
                  <span className="team-work">
                    <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round">
                      <path d="M2.5 14V3.5l6-1.5V14M8.5 6h5V14M1.5 14h13M4.5 5.5h2M4.5 8h2M4.5 10.5h2M10.5 8.5h1M10.5 11h1" />
                    </svg>
                    {p.workplace}
                  </span>
                )}
              </span>
              {href && <i className="team-link" aria-hidden="true">↗</i>}
            </>
          );
          return (
            <li key={`${p.name}-${i}`} className="team-card">
              {href ? (
                <a href={href} target="_blank" rel="noreferrer" aria-label={`${p.name}${p.designation ? `, ${p.designation}` : ""}${p.workplace ? ` at ${p.workplace}` : ""} (opens profile)`}>
                  {body}
                </a>
              ) : (
                <div>{body}</div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** "A", "A and B", "A, B and C" */
export function joinNames(names: string[]) {
  if (names.length <= 1) return names.join("");
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}
