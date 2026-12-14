"use client";

import Icon from "./icons";
import { docKind, safeDocUrl } from "@/lib/documents";
import type { ProjectDocument } from "@/lib/types";

/** List editor for a project's document links (title, link, optional note). */
export default function DocumentsEditor({ value, onChange, idPrefix }: { value: ProjectDocument[]; onChange: (v: ProjectDocument[]) => void; idPrefix: string }) {
  const docs = Array.isArray(value) ? value : [];
  const set = (i: number, key: keyof ProjectDocument, v: string) => onChange(docs.map((d, j) => (j === i ? { ...d, [key]: v } : d)));
  const move = (i: number, d: -1 | 1) => {
    const t = i + d;
    if (t < 0 || t >= docs.length) return;
    const next = [...docs];
    [next[i], next[t]] = [next[t], next[i]];
    onChange(next);
  };
  const remove = (i: number) => {
    if (window.confirm(`Remove “${docs[i]?.title || "this document"}”?`)) onChange(docs.filter((_, j) => j !== i));
  };

  return (
    <div className="cms-people">
      {docs.length === 0 && (
        <p className="cms-people-empty">No documents yet. Add links to a report, paper, slides or a Google Drive / OneDrive file. Make sure the file is shared so anyone with the link can view it.</p>
      )}
      {docs.map((d, i) => {
        const id = (k: string) => `${idPrefix}-d${i}-${k}`;
        const url = safeDocUrl(d.url);
        const kind = url ? docKind(url) : null;
        const badUrl = !!d.url?.trim() && !url;
        return (
          <div className="cms-person" key={i}>
            <div className="cms-person-head">
              <b>
                {kind && <span className="cms-doc-kind">{kind.label}</span>}
                {d.title || `Document ${i + 1}`}
              </b>
              <div className="cms-person-actions">
                {url && <a className="cms-doc-open" href={url} target="_blank" rel="noreferrer" title="Open link"><Icon name="external" size={14} /></a>}
                <button type="button" title="Move up" disabled={i === 0} onClick={() => move(i, -1)}><Icon name="up" size={14} /></button>
                <button type="button" title="Move down" disabled={i === docs.length - 1} onClick={() => move(i, 1)}><Icon name="down" size={14} /></button>
                <button type="button" title="Remove" className="danger" onClick={() => remove(i)}><Icon name="trash" size={14} /></button>
              </div>
            </div>
            <div className="cms-person-grid">
              <div className="cms-field">
                <label htmlFor={id("title")}>Title</label>
                <input id={id("title")} className="cms-input" value={d.title || ""} placeholder="e.g. Final project report" onChange={e => set(i, "title", e.target.value)} />
              </div>
              <div className="cms-field">
                <label htmlFor={id("url")}>Document link</label>
                <input id={id("url")} className="cms-input" type="url" value={d.url || ""} placeholder="https://… (PDF, Google Drive, OneDrive, arXiv…)" onChange={e => set(i, "url", e.target.value)} />
                {badUrl && <small className="cms-error">This doesn&apos;t look like a web link. Start it with https://</small>}
              </div>
              <div className="cms-field is-full">
                <label htmlFor={id("note")}>Short note <em>optional</em></label>
                <input id={id("note")} className="cms-input" value={d.note || ""} placeholder="e.g. 42 pages · submitted for MSc Robotics & AI" onChange={e => set(i, "note", e.target.value)} />
              </div>
            </div>
          </div>
        );
      })}
      <button type="button" className="cms-btn cms-btn--ghost cms-people-add" onClick={() => onChange([...docs, { title: "", url: "", note: "" }])}>
        <Icon name="plus" size={15} /> Add document link
      </button>
    </div>
  );
}
