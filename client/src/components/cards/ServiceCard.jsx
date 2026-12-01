import { Link } from 'react-router-dom';
import {
  AppWindow,
  Bot,
  Chrome,
  Code2,
  Monitor,
  MapPin,
  Megaphone,
  Search,
  Sparkles,
  Share2,
  Smartphone,
  Target,
  Wrench,
  ArrowUpRight,
} from 'lucide-react';
import { Badge } from '@futurexy/shared';
import { TiltCard } from '../fx/TiltCard.jsx';

const ICONS = {
  code: Code2,
  wrench: Wrench,
  smartphone: Smartphone,
  search: Search,
  'map-pin': MapPin,
  megaphone: Megaphone,
  'share-2': Share2,
  target: Target,
  bot: Bot,
  'app-window': AppWindow,
  sparkles: Sparkles,
  chrome: Chrome,
  monitor: Monitor,
};

export function ServiceCard({ service, detailed = false }) {
  const Icon = ICONS[service.icon] ?? Code2;

  return (
    <TiltCard as="article" className="service-card">
      <div className="service-card__top">
        <span className="service-card__icon" aria-hidden="true">
          <Icon size={18} strokeWidth={1.75} />
        </span>
        <Badge>{service.category}</Badge>
      </div>

      <h3 className="service-card__title">{service.title}</h3>
      <p className="service-card__text">{service.shortDescription ?? service.summary}</p>

      {detailed && service.features?.length > 0 ? (
        <ul className="service-card__list">
          {service.features.slice(0, 4).map((feature) => (
            <li key={feature}>{feature}</li>
          ))}
        </ul>
      ) : null}

      <Link className="service-card__link" to={`/services/${service.slug}`}>
        View service
        <ArrowUpRight size={14} aria-hidden="true" />
      </Link>
    </TiltCard>
  );
}
