import { Link, useParams } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Code2,
  ExternalLink,
  MapPin,
  Search,
  Smartphone,
  Sparkles,
  Waypoints,
} from 'lucide-react';
import { SupportButtons } from '@futurexy/shared';
import { getProjectBySlug, projects } from '../data/projects.js';
import { clientEnv } from '../config/env.js';
import { projectNode } from '../seo/structuredData.js';
import { usePageMeta } from '../hooks/usePageMeta.js';
import { Reveal } from '../components/fx/Reveal.jsx';

const WORK_ICONS = {
  code: Code2,
  search: Search,
  sparkles: Sparkles,
  smartphone: Smartphone,
  'map-pin': MapPin,
  map: Waypoints,
};

const initials = (name) =>
  name
    .split(/\s+/)
    .map((word) => word.charAt(0))
    .join('')
    .slice(0, 2)
    .toUpperCase();

export function ProjectCaseStudyPage() {
  const { slug } = useParams();
  const project = getProjectBySlug(slug);

  const projectUrl = project && clientEnv.siteUrl ? `${clientEnv.siteUrl}/projects/${project.slug}` : '';

  usePageMeta({
    title: project ? `${project.name} Case Study` : 'Project not found',
    description: project?.summary,
    keywords: project
      ? [`${project.name} case study`, 'FUTURE XY project', project.category, 'web development case study']
      : undefined,
    image: project?.image || undefined,
    noindex: !project,
    breadcrumbs: project
      ? [
          { name: 'Home', path: '/' },
          { name: 'Projects', path: '/projects' },
          { name: project.name, path: `/projects/${project.slug}` },
        ]
      : undefined,
    structuredData: project ? projectNode(clientEnv.siteUrl, project, projectUrl) : null,
  });

  if (!project) {
    return (
      <div className="container" style={{ paddingBlock: 80 }}>
        <h1 className="page-head__title">Project not found</h1>
        <p className="muted" style={{ marginTop: 12 }}>
          That case study does not exist or has not been published yet.
        </p>
        <div style={{ marginTop: 20 }}>
          <Link className="ui-btn ui-btn--secondary ui-btn--sm" to="/projects">
            Back to projects
          </Link>
        </div>
      </div>
    );
  }

  const others = projects.filter((item) => item.slug !== project.slug).slice(0, 2);

  return (
    <>
      <div className="container">
        <nav className="breadcrumb" aria-label="Breadcrumb">
          <Link to="/">Home</Link>
          <span aria-hidden="true">/</span>
          <Link to="/projects">Projects</Link>
          <span aria-hidden="true">/</span>
          <strong>{project.name}</strong>
        </nav>
      </div>

      <section className="section section--tight project-hero">
        <div className="container project-hero__grid">
          <div className="project-hero__copy">
            <span className="eyebrow">Case study</span>
            <h1 className="project-hero__title">{project.name}</h1>
            <p className="project-hero__category">{project.category}</p>
            <p className="project-hero__lead">{project.summary}</p>

            <div className="project-hero__actions">
              {project.url ? (
                <a className="ui-btn ui-btn--primary ui-btn--lg" href={project.url} target="_blank" rel="noopener noreferrer">
                  Visit Live Website
                  <ExternalLink size={15} aria-hidden="true" />
                </a>
              ) : null}
              <Link className="ui-btn ui-btn--secondary ui-btn--lg" to="/contact">
                Start a similar project
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="project-hero__visual" aria-hidden="true">
            {project.image ? (
              <img src={project.image} alt="" />
            ) : (
              <>
                <span className="project-hero__monogram">{project.monogram ?? initials(project.name)}</span>
                <span className="project-hero__ring" />
                <span className="project-hero__domain">{project.domain}</span>
              </>
            )}
          </div>
        </div>
      </section>

      <section className="section section--tight" aria-labelledby="overview-title">
        <div className="container case-layout">
          <Reveal className="case-prose">
            <span className="eyebrow">Project overview</span>
            <h2 className="section__title" id="overview-title" style={{ marginTop: 12 }}>
              The business behind the storefront
            </h2>
            {project.overview.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </Reveal>

          <Reveal className="case-side" delay={80}>
            <h3 className="case-side__title">Project at a glance</h3>
            <dl className="case-facts">
              <div>
                <dt>Client</dt>
                <dd>{project.name}</dd>
              </div>
              <div>
                <dt>Category</dt>
                <dd>{project.category}</dd>
              </div>
              {project.url ? (
                <div>
                  <dt>Website</dt>
                  <dd>
                    <a href={project.url} target="_blank" rel="noopener noreferrer">
                      {project.domain}
                      <ArrowUpRight size={12} aria-hidden="true" />
                    </a>
                  </dd>
                </div>
              ) : null}
              <div>
                <dt>Services delivered</dt>
                <dd>{project.work.map((item) => item.title).join(' · ')}</dd>
              </div>
            </dl>
          </Reveal>
        </div>
      </section>

      <section className="section section--bordered" aria-labelledby="work-title">
        <div className="container">
          <div className="section__head">
            <div>
              <span className="eyebrow">Our work</span>
              <h2 className="section__title" id="work-title">
                What we delivered
              </h2>
            </div>
          </div>

          <div className="grid grid--3 work-grid">
            {project.work.map((item, index) => {
              const Icon = WORK_ICONS[item.icon] ?? Code2;
              return (
                <Reveal key={item.key} delay={index * 60} className="work-card">
                  <span className="work-card__icon" aria-hidden="true">
                    <Icon size={18} strokeWidth={1.7} />
                  </span>
                  <h3 className="work-card__title">{item.title}</h3>
                  <p className="work-card__text">{item.description}</p>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      <section className="section section--bordered" aria-labelledby="preview-title">
        <div className="container">
          <div className="section__head">
            <div>
              <span className="eyebrow">Website preview</span>
              <h2 className="section__title" id="preview-title">
                The live storefront
              </h2>
              <p className="section__lead" style={{ marginTop: 12 }}>
                {project.image
                  ? 'Captured from the live website.'
                  : 'Open the live website to see the storefront as customers do.'}
              </p>
            </div>
            {project.url ? (
              <a className="ui-btn ui-btn--ghost ui-btn--sm" href={project.url} target="_blank" rel="noopener noreferrer">
                Visit Website
                <ExternalLink size={13} aria-hidden="true" />
              </a>
            ) : null}
          </div>

          <div className="site-preview">
            <div className="site-preview__bar" aria-hidden="true">
              <span className="site-preview__dots">
                <i />
                <i />
                <i />
              </span>
              <span className="site-preview__url">{project.domain}</span>
              <span className="site-preview__status">LIVE</span>
            </div>

            {project.image ? (
              <div className="site-preview__frame">
                <img src={project.image} alt={`${project.name} website screenshot`} loading="lazy" />
              </div>
            ) : (
              <div className="site-preview__placeholder">
                <span className="site-preview__monogram">{project.monogram ?? initials(project.name)}</span>
                <p className="site-preview__label">Live site · {project.domain}</p>
                {project.url ? (
                  <a className="ui-btn ui-btn--primary ui-btn--sm" href={project.url} target="_blank" rel="noopener noreferrer">
                    Open {project.name}
                    <ExternalLink size={13} aria-hidden="true" />
                  </a>
                ) : null}
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="section section--bordered" aria-labelledby="story-title">
        <div className="container">
          <div className="section__head">
            <div>
              <span className="eyebrow">Project story</span>
              <h2 className="section__title" id="story-title">
                Bringing an Ethiopian clothing brand online
              </h2>
            </div>
          </div>

          <Reveal className="case-prose case-prose--wide">
            {project.story.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </Reveal>
        </div>
      </section>

      <section className="section section--bordered" aria-labelledby="results-title">
        <div className="container">
          <div className="section__head">
            <div>
              <span className="eyebrow">Results &amp; impact</span>
              <h2 className="section__title" id="results-title">
                What changed
              </h2>
              {project.resultsNote ? (
                <p className="section__lead" style={{ marginTop: 12 }}>
                  {project.resultsNote}
                </p>
              ) : null}
            </div>
          </div>

          <ul className="results-list">
            {project.results.map((item, index) => (
              <Reveal as="li" key={item} delay={index * 50}>
                <span className="results-list__index" aria-hidden="true">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span>{item}</span>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      <section className="section section--tight">
        <div className="container">
          <div className="cta">
            <div>
              <h2 className="cta__title">Have a business that needs a digital home?</h2>
              <p className="cta__text">
                Website development, search visibility and local discovery — planned together, built
                once, documented properly.
              </p>
            </div>
            <div className="row" style={{ gap: 10 }}>
              <Link className="ui-btn ui-btn--primary ui-btn--lg" to="/contact">
                Start Your Project
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <SupportButtons size="sm" />
            </div>
          </div>
        </div>
      </section>

      {others.length ? (
        <section className="section section--tight">
          <div className="container">
            <div className="section__head">
              <div>
                <span className="eyebrow">More work</span>
                <h2 className="section__title">Other projects</h2>
              </div>
              <Link className="ui-btn ui-btn--ghost ui-btn--sm" to="/projects">
                All projects
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>
            <div className="grid grid--2">
              {others.map((item) => (
                <Link className="project-card project-card--compact" key={item.slug} to={`/projects/${item.slug}`}>
                  <span className="project-card__monogram">{item.monogram ?? initials(item.name)}</span>
                  <span>
                    <strong>{item.name}</strong>
                    <small>{item.category}</small>
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      ) : null}
    </>
  );
}
