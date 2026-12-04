"use client";

import Icon from "./icons";
import ImageUploader from "./ImageUploader";
import type { CoAuthor } from "@/lib/types";

/** Small list editor for a project's co-authors (name, designation, workplace, link, photo). */
export default function PeopleEditor({ value, onChange, idPrefix }: { value: CoAuthor[]; onChange: (v: CoAuthor[]) => void; idPrefix: string }) {
  const people = Array.isArray(value) ? value : [];
  const set = (i: number, key: keyof CoAuthor, v: string) => onChange(people.map((p, j) => (j === i ? { ...p, [key]: v } : p)));
  const move = (i: number, d: -1 | 1) => {
    const t = i + d;
    if (t < 0 || t >= people.length) return;
    const next = [...people];
    [next[i], next[t]] = [next[t], next[i]];
    onChange(next);
  };
  const remove = (i: number) => {
    const who = people[i]?.name || "this co-author";
    if (window.confirm(`Remove ${who}?`)) onChange(people.filter((_, j) => j !== i));
  };

  return (
    <div className="cms-people">
      {people.length === 0 && <p className="cms-people-empty">No co-authors yet. Add the people who built this with you.</p>}
      {people.map((p, i) => {
        const id = (k: string) => `${idPrefix}-p${i}-${k}`;
        return (
          <div className="cms-person" key={i}>
            <div className="cms-person-head">
              <b>{p.name || `Co-author ${i + 1}`}</b>
              <div className="cms-person-actions">
                <button type="button" title="Move up" disabled={i === 0} onClick={() => move(i, -1)}><Icon name="up" size={14} /></button>
                <button type="button" title="Move down" disabled={i === people.length - 1} onClick={() => move(i, 1)}><Icon name="down" size={14} /></button>
                <button type="button" title="Remove" className="danger" onClick={() => remove(i)}><Icon name="trash" size={14} /></button>
              </div>
            </div>
            <div className="cms-person-grid">
              <div className="cms-field">
                <label htmlFor={id("name")}>Name</label>
                <input id={id("name")} className="cms-input" value={p.name || ""} placeholder="Full name" onChange={e => set(i, "name", e.target.value)} />
              </div>
              <div className="cms-field">
                <label htmlFor={id("designation")}>Designation</label>
                <input id={id("designation")} className="cms-input" value={p.designation || ""} placeholder="e.g. Research Engineer" onChange={e => set(i, "designation", e.target.value)} />
              </div>
              <div className="cms-field">
                <label htmlFor={id("workplace")}>Workplace</label>
                <input id={id("workplace")} className="cms-input" value={p.workplace || ""} placeholder="e.g. London Metropolitan University" onChange={e => set(i, "workplace", e.target.value)} />
              </div>
              <div className="cms-field">
                <label htmlFor={id("url")}>Profile link <em>optional</em></label>
                <input id={id("url")} className="cms-input" type="url" value={p.url || ""} placeholder="LinkedIn, GitHub or website" onChange={e => set(i, "url", e.target.value)} />
              </div>
              <div className="cms-field is-full">
                <label>Photo <em>optional</em></label>
                <ImageUploader value={p.imageUrl} onChange={url => set(i, "imageUrl", url)} />
              </div>
            </div>
          </div>
        );
      })}
      <button type="button" className="cms-btn cms-btn--ghost cms-people-add" onClick={() => onChange([...people, { name: "", designation: "", workplace: "", url: "", imageUrl: "" }])}>
        <Icon name="plus" size={15} /> Add co-author
      </button>
    </div>
  );
}
