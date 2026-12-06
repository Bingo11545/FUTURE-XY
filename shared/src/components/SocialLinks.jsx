/*
 * Brand marks are inline so the shared package keeps no icon dependency and both
 * apps render identical icons. No emoji is used anywhere in the interface.
 */

const ICONS = {
  telegramContact: (
    <path d="M21.5 3.5 2.8 10.2c-.8.3-.8 1.4 0 1.7l4.6 1.6 1.7 5.2c.3.8 1.3.9 1.8.3l2.6-3 4.5 3.2c.7.5 1.6.1 1.8-.7l3-13.3c.2-.9-.7-1.6-1.3-1.4Z" />
  ),
  whatsapp: (
    <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 1.9a8.1 8.1 0 1 1-4.2 15l-.3-.2-2.9.8.8-2.8-.2-.3A8.1 8.1 0 0 1 12 3.9Zm-2.6 4c-.2 0-.5.1-.7.4-.3.3-.9.9-.9 2s.8 2.3.9 2.5c.1.2 1.6 2.6 4 3.6 2 .8 2.4.7 2.8.6.4 0 1.3-.5 1.5-1.1.2-.6.2-1 .1-1.1l-.6-.3-1.5-.7c-.2-.1-.4-.1-.6.1l-.7.9c-.1.2-.3.2-.5.1a6.6 6.6 0 0 1-3.2-2.8c-.1-.2 0-.3.1-.4l.5-.6c.1-.2.1-.3 0-.5l-.7-1.6c-.1-.4-.3-.4-.5-.4Z" />
  ),
  telegramGroup: (
    <path d="M9 4a3 3 0 1 0 0 6 3 3 0 0 0 0-6Zm7 2a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5ZM9 11.5c-3 0-6 1.5-6 3.4V17h12v-2.1c0-1.9-3-3.4-6-3.4Zm7 .5c-.7 0-1.4.1-2 .3 1.2.9 2 2.1 2 3.5V17h6v-1.7c0-1.7-2.7-3.3-6-3.3Z" />
  ),
  telegramChannel: (
    <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v9a2.5 2.5 0 0 1-2.5 2.5H12l-4.2 3.1c-.5.4-1.3 0-1.3-.7V17h-.1A2.5 2.5 0 0 1 4 14.5v-9Zm4.2 3.2 7-2.3c.5-.2.9.4.6.8l-4 4.3-.2 2c0 .6-.8.7-1 .2l-1-2.2-1.6-1.9c-.4-.4-.2-1 .2-.9Z" />
  ),
  tiktok: (
    <path d="M16.5 2h-3v13.1a2.6 2.6 0 1 1-2-2.5V9.5a5.7 5.7 0 1 0 5 5.6V8.7c.9.7 2 1.1 3.2 1.2V6.8a3.2 3.2 0 0 1-3.2-3.2V2Z" />
  ),
  x: (
    <path d="M17.7 3h3.1l-6.8 7.8L22 21h-6.3l-4.9-6.4L5.2 21H2l7.3-8.3L2.3 3h6.4l4.4 5.8L17.7 3Zm-1.1 16.2h1.7L6.4 4.7H4.6l12 14.5Z" />
  ),
  facebook: (
    <path d="M13.5 21v-7.4h2.5l.4-2.9h-2.9V8.9c0-.8.2-1.4 1.4-1.4h1.6V4.9c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.5-4 4.2v2.3H8v2.9h2.6V21h2.9Z" />
  ),
  linkedin: (
    <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14ZM8.3 18v-7H6v7h2.3ZM7.1 9.9a1.3 1.3 0 1 0 0-2.6 1.3 1.3 0 0 0 0 2.6ZM18 18v-3.9c0-2.1-1.1-3.1-2.6-3.1-1.2 0-1.7.7-2 1.1v-1h-2.3V18h2.3v-3.5c0-.9.2-1.8 1.3-1.8s1.1 1 1.1 1.9V18H18Z" />
  ),
};

/** Icon keys map to the shared social link keys. */
export function SocialIcon({ name, size = 16 }) {
  const path = ICONS[name] ?? ICONS.telegramContact;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      {path}
    </svg>
  );
}

/**
 * Renders a row of official social links. Accepts records with
 * { key, label, url } — callers decide filtering via publicSocialLinks().
 */
export function SocialLinks({ links = [], className = '', showLabels = false, size = 16 }) {
  if (!links.length) return null;

  return (
    <ul className={`social-row ${className}`.trim()}>
      {links.map((link) => (
        <li key={link.key}>
          <a
            className={`social-link${showLabels ? ' social-link--labelled' : ''}`}
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`FUTURE XY on ${link.label} (opens in a new tab)`}
            title={link.label}
          >
            <SocialIcon name={link.key} size={size} />
            {showLabels ? <span>{link.label}</span> : null}
          </a>
        </li>
      ))}
    </ul>
  );
}
