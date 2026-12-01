import { Link } from 'react-router-dom';
import { ArrowUpRight, ExternalLink } from 'lucide-react';
import { TiltCard } from '../fx/TiltCard.jsx';

const initials = (name) =>
  name
    .split(/\s+/)
    .map((word) => word.charAt(0))
    .join('')
    .slice(0, 2)
    .toUpperCase();

export function ProjectCard({ project, featured = false }) {
  return (
    <TiltCard className={`project-card${featured ? ' project-card--featured' : ''}`}>
      <Link className="project-card__media" to={`/projects/${project.slug}`} tabIndex={-1} aria-hidden="true">
        {project.image ? (
          <img src={project.image} alt="" loading="lazy" />
        ) : (
          <span className="project-card__monogram">{project.monogram ?? initials(project.name)}</span>
        )}
        <span className="project-card__scan" />
      </Link>

      <div className="project-card__body">
        <span className="project-card__category">{project.shortCategory ?? project.category}</span>
        <h3 className="project-card__title">
          <Link to={`/projects/${project.slug}`}>{project.name}</Link>
        </h3>
        <p className="project-card__text">{project.shortDescription ?? project.summary}</p>

        {project.work?.length ? (
          <ul className="project-card__tags">
            {project.work.slice(0, 4).map((item) => (
              <li key={item.key}>{item.title}</li>
            ))}
            {project.work.length > 4 ? <li>+{project.work.length - 4} more</li> : null}
          </ul>
        ) : null}

        <div className="project-card__actions">
          <Link className="ui-btn ui-btn--secondary ui-btn--sm" to={`/projects/${project.slug}`}>
            View Case Study
            <ArrowUpRight size={14} aria-hidden="true" />
          </Link>
          {project.url ? (
            <a
              className="ui-btn ui-btn--ghost ui-btn--sm"
              href={project.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              Visit Website
              <ExternalLink size={13} aria-hidden="true" />
            </a>
          ) : null}
        </div>
      </div>
    </TiltCard>
  );
}
