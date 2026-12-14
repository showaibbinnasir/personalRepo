import { docKind, safeDocUrl } from "@/lib/documents";
import type { ProjectDocument } from "@/lib/types";

const ICONS: Record<string, string> = {
  // simple line icons (24×24)
  doc: "M7 3h7l5 5v13H7zM14 3v5h5M10 12h6M10 15.5h6M10 19h4",
  pdf: "M7 3h7l5 5v13H7zM14 3v5h5",
  slides: "M3.5 5h17v11h-17zM12 16v4M8.5 20h7",
  sheet: "M4 4h16v16H4zM4 9.5h16M4 15h16M10 4v16",
  paper: "M6 3h12v18H6zM9 7h6M9 10.5h6M9 14h4",
  code: "M8.5 8 4.5 12l4 4M15.5 8l4 4-4 4M13.5 5.5l-3 13",
  video: "M3.5 6h13v12h-13zM16.5 10.5l4-2.5v8l-4-2.5",
  drive: "M8.5 4h7l5.5 9.5-3.5 6h-11L3 13.5zM8.5 4l5.5 9.5M15.5 4 10 13.5M3 13.5h18",
  link: "M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1"
};

/** Project documents: reports, papers, slides… as link cards. */
export default function ProjectDocuments({ docs }: { docs: ProjectDocument[] }) {
  const items = docs
    .map(d => ({ ...d, href: safeDocUrl(d.url) }))
    .filter(d => d.href && (d.title?.trim() || d.href));
  if (!items.length) return null;
  return (
    <section className="project-team project-docs" aria-labelledby="project-docs-heading">
      <div className="project-specs-head">
        <span id="project-docs-heading">{"// Documents"}</span>
        <span>{items.length} {items.length === 1 ? "file" : "files"}</span>
      </div>
      <ul className="docs-grid">
        {items.map((d, i) => {
          const k = docKind(d.href);
          const host = (() => { try { return new URL(d.href).hostname.replace(/^www\./, ""); } catch { return ""; } })();
          return (
            <li key={`${d.href}-${i}`}>
              <a className={`doc-card doc-card--${k.kind}`} href={d.href} target="_blank" rel="noreferrer">
                <span className="doc-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d={ICONS[k.kind] || ICONS.link} />
                  </svg>
                  {k.kind === "pdf" && <b>PDF</b>}
                </span>
                <span className="doc-text">
                  <strong>{d.title?.trim() || host || "Document"}</strong>
                  {d.note && <span className="doc-note">{d.note}</span>}
                  <span className="doc-meta">
                    <em>{k.label}</em>
                    {host && k.label.toLowerCase() !== host && <span>{host}</span>}
                  </span>
                </span>
                <i className="team-link" aria-hidden="true">↗</i>
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
