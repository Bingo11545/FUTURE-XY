import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { SupportButtons } from '@futurexy/shared';
import { projects } from '../data/projects.js';
import { usePageMeta } from '../hooks/usePageMeta.js';
import { ProjectCard } from '../components/cards/ProjectCard.jsx';
import { Reveal } from '../components/fx/Reveal.jsx';

export function ProjectsPage() {
  usePageMeta({
    title: 'Our Projects',
    description:
      'Real projects built and optimized by FUTURE XY — including YeshiCloth, an Ethiopian fashion e-commerce storefront delivered with website development, SEO, GEO, PWA, Google Business Profile and local SEO work.',
    keywords: [
      'FUTURE XY projects',
      'web development case study',
      'Ethiopian e-commerce website',
      'YeshiCloth',
      'SEO case study',
      'PWA development',
    ],
    pageType: 'CollectionPage',
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Projects', path: '/projects' },
    ],
  });

  return (
    <>
      <header className="page-head page-head--projects">
        <div className="container">
          <span className="eyebrow">Our Projects</span>
          <h1 className="page-head__title">Real projects. Practical solutions.</h1>
          <p className="page-head__lead">
            Digital experiences built to grow. Each case study documents what the business needed,
            what we delivered and what changed — without inflated numbers.
          </p>
          <div className="page-head__actions">
            <SupportButtons size="sm" />
          </div>
        </div>
      </header>

      <section className="section">
        <div className="container">
          <div className="grid grid--2 project-grid">
            {projects.map((project, index) => (
              <Reveal key={project.slug} delay={index * 80}>
                <ProjectCard project={project} featured={project.featured} />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--tight">
        <div className="container">
          <div className="cta">
            <div>
              <h2 className="cta__title">Want a project like this?</h2>
              <p className="cta__text">
                Tell us what the business needs. We will reply with scope, timeline and a written
                plan before anything is built.
              </p>
            </div>
            <Link className="ui-btn ui-btn--primary ui-btn--lg" to="/contact">
              Start Your Project
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
