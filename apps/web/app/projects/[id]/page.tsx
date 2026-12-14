import { getPortfolio } from "@/lib/api";
import { notFound, permanentRedirect } from "next/navigation";
import { findProject, projectPath, projectSlugs } from "@/lib/projectSlug";
import { sanitizeRichText } from "@/lib/richtext";
import SiteHeader from "@/components/SiteHeader";
import ShareButtons from "@/components/ShareButtons";
import StoryShare from "@/components/StoryShare";
import LicenseBadge from "@/components/LicenseBadge";
import CoAuthors, { cleanCoAuthors, joinNames } from "@/components/CoAuthors";
import ProjectDocuments from "@/components/ProjectDocuments";
import { getLicense } from "@/lib/licenses";
import type { CSSProperties } from "react";
import type { Metadata } from "next";

export const revalidate = 60;

import { hasRichContent, metaDescription, SITE_URL, uniqueList } from "@/lib/site";

export async function generateStaticParams() {
  const portfolio = await getPortfolio();
  if (!portfolio) return [];
  const visible = portfolio.projects.filter(p => p.visible !== false);
  const slugs = projectSlugs(visible);
  return visible.map(p => ({ id: slugs.get(p.id)! }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const portfolio = await getPortfolio();
  const { project, slug } = findProject(portfolio?.projects || [], id);
  if (!project) return { title: "Project not found", robots: { index: false } };

  const title = project.title;
  const description = metaDescription(project.summary || `${project.title} — a project by ${portfolio?.profile.name}.`);
  const url = `${SITE_URL}/projects/${slug}`;
  // Projects without a cover get a generated, branded preview card.
  const image = project.imageUrl || `${url}/og`;

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      type: "article",
      images: [{ url: image, alt: project.title, ...(project.imageUrl ? {} : { width: 1200, height: 630 }) }]
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image]
    }
  };
}

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const portfolio = await getPortfolio();
  if (!portfolio) return <main className="offline"><p>Portfolio API is not available.</p></main>;

  const { project, slug, isCanonical } = findProject(portfolio.projects, id);
  if (!project) notFound();
  // Old /projects/<id> links redirect to the readable URL.
  if (!isCanonical) permanentRedirect(`/projects/${slug}`);

  const styles = {
    "--accent": portfolio.siteSettings.accent,
    "--bg": portfolio.siteSettings.background,
    "--fg": portfolio.siteSettings.foreground,
    "--muted": portfolio.siteSettings.muted,
  } as CSSProperties;

  const url = `${SITE_URL}/projects/${slug}`;
  const shareText = project.summary || `${project.title}, a project by ${portfolio.profile.name}.`;
  const storyPath = `/projects/${slug}/story`;
  const html = hasRichContent(project.description) ? sanitizeRichText(project.description) : "";
  const tech = uniqueList(project.tech);

  // Next project (wrapping around), in the same order as the homepage.
  const ordered = portfolio.projects.filter(p => p.visible !== false).sort((a, b) => (a.order || 0) - (b.order || 0));
  const position = ordered.findIndex(p => p.id === project.id);
  const nextProject = ordered.length > 1 ? ordered[(position + 1) % ordered.length] : null;

  const license = getLicense(project.license);
  const coAuthors = cleanCoAuthors(project.coAuthors);
  const projectLd = {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    name: project.title,
    image: project.imageUrl || undefined,
    url,
    description: metaDescription(project.summary, 300) || undefined,
    creator: { "@type": "Person", name: portfolio.profile.name },
    ...(coAuthors.length
      ? { contributor: coAuthors.map(p => ({ "@type": "Person", name: p.name, ...(p.designation ? { jobTitle: p.designation } : {}), ...(p.workplace ? { worksFor: { "@type": "Organization", name: p.workplace } } : {}), ...(p.url ? { url: p.url } : {}) })) }
      : {}),
    keywords: project.tech?.length ? project.tech.join(", ") : undefined,
    license: license?.url || license?.name,
    ...(project.liveUrl ? { sameAs: [project.liveUrl] } : {})
  };

  return (
    <main className="project-detail-page" style={styles}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(projectLd).replace(/</g, "\\u003c") }}
      />
      <SiteHeader name={portfolio.profile.shortName} email={portfolio.profile.email} />

      <article className="project-detail">
        <a className="back-link" href="/#work">← All projects</a>
        <div className="project-detail-kicker">
          <span>{project.category || "Project"}</span>
          <span>{html ? "Case study" : "Project"}</span>
          {license && <span>{license.id === "Proprietary" ? "All rights reserved" : `${license.short} licensed`}</span>}
        </div>

        <h1>{project.title}</h1>
        {coAuthors.length > 0 && (
          <p className="project-byline">
            By <strong>{portfolio.profile.name}</strong> with {joinNames(coAuthors.map(p => p.name))}
          </p>
        )}
        {project.summary && <p className="project-detail-summary">{project.summary}</p>}

        <div className="post-share-row project-share-row">
          <StoryShare slug={project.id} url={url} title={project.title} imagePath={storyPath} noun="project" />
          <ShareButtons url={url} title={project.title} text={shareText} noun="project" compact />
        </div>

        {(tech.length > 0 || project.liveUrl || project.githubUrl || license) && (
          <section className="project-specs" aria-label="Project details">
            {tech.length > 0 && (
              <div className="project-specs-stack">
                <div className="project-specs-head">
                  <span>{"// Tech stack"}</span>
                  <span>{tech.length} {tech.length === 1 ? "technology" : "technologies"}</span>
                </div>
                <ul className="chips chips--lg">
                  {tech.map((item, i) => <li key={`${item}-${i}`}>{item}</li>)}
                </ul>
              </div>
            )}
            {(project.liveUrl || project.githubUrl) && (
              <div className="project-actions">
                {project.liveUrl && (
                  <a className="project-action project-action--primary" href={project.liveUrl} target="_blank" rel="noreferrer">
                    View live <i aria-hidden="true">↗</i>
                  </a>
                )}
                {project.githubUrl && (
                  <a className="project-action" href={project.githubUrl} target="_blank" rel="noreferrer">
                    Source code <i aria-hidden="true">↗</i>
                  </a>
                )}
              </div>
            )}
            {license && (
              <div className="project-license">
                <span className="project-license-label">{"// Licence"}</span>
                <LicenseBadge value={project.license} size="lg" />
                {license.summary && <p>{license.summary}</p>}
                {license.url && (
                  <a href={license.url} target="_blank" rel="noreferrer license">Read the licence <i aria-hidden="true">↗</i></a>
                )}
              </div>
            )}
          </section>
        )}

        <CoAuthors people={coAuthors} />
        <ProjectDocuments docs={project.documents || []} />

        {project.imageUrl && <img className="project-detail-cover" data-reveal="zoom" src={project.imageUrl} alt={project.title} />}

        {html && <div className="project-article" dangerouslySetInnerHTML={{ __html: html }} />}

        <div className="post-share-footer project-share-footer">
          <ShareButtons url={url} title={project.title} text={shareText} noun="project" />
          <StoryShare slug={project.id} url={url} title={project.title} imagePath={storyPath} noun="project" />
        </div>

        <nav className="project-detail-footer" aria-label="More projects">
          <a href="/#work"><small>← Back</small><strong>All projects</strong></a>
          {nextProject && (
            <a href={projectPath(portfolio.projects.filter(p => p.visible !== false), nextProject)} className="next">
              <small>Next project →</small>
              <strong>{nextProject.title}</strong>
            </a>
          )}
        </nav>
      </article>
    </main>
  );
}