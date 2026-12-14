/** Recognise what a document link points to, for its badge and icon. */
export type DocKind = { label: string; kind: "pdf" | "doc" | "slides" | "sheet" | "paper" | "code" | "video" | "drive" | "link" };

export function docKind(url: string): DocKind {
  let u: URL | null = null;
  try { u = new URL(url); } catch { /* not a full URL */ }
  const host = (u?.hostname || "").replace(/^www\./, "");
  const path = (u?.pathname || url).toLowerCase();
  const ext = path.match(/\.([a-z0-9]{2,5})$/)?.[1] || "";
  if (ext === "pdf") return { label: "PDF", kind: "pdf" };
  if (["doc", "docx", "odt", "rtf"].includes(ext)) return { label: "Word", kind: "doc" };
  if (["ppt", "pptx", "key", "odp"].includes(ext)) return { label: "Slides", kind: "slides" };
  if (["xls", "xlsx", "csv", "ods"].includes(ext)) return { label: "Sheet", kind: "sheet" };
  if (host === "docs.google.com") {
    if (path.startsWith("/presentation")) return { label: "Google Slides", kind: "slides" };
    if (path.startsWith("/spreadsheets")) return { label: "Google Sheets", kind: "sheet" };
    return { label: "Google Docs", kind: "doc" };
  }
  if (host === "drive.google.com") return { label: "Google Drive", kind: "drive" };
  if (/(^|\.)sharepoint\.com$|onedrive\.live\.com$|1drv\.ms$/.test(host)) return { label: "OneDrive", kind: "drive" };
  if (host === "dropbox.com") return { label: "Dropbox", kind: "drive" };
  if (["arxiv.org", "doi.org", "researchgate.net", "ieeexplore.ieee.org", "scholar.google.com", "dl.acm.org", "link.springer.com", "sciencedirect.com", "overleaf.com"].includes(host)) return { label: "Paper", kind: "paper" };
  if (["github.com", "gitlab.com", "bitbucket.org"].includes(host)) return { label: "Code", kind: "code" };
  if (["youtube.com", "youtu.be", "vimeo.com"].includes(host)) return { label: "Video", kind: "video" };
  return { label: host || "Link", kind: "link" };
}

export const safeDocUrl = (url?: string) => (url && /^https?:\/\//i.test(url.trim()) ? url.trim() : url && /^[\w.-]+\.[a-z]{2,}(\/|$)/i.test(url.trim()) ? `https://${url.trim()}` : "");
