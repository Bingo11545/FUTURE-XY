import { socialLinks } from '../constants/socialLinks.js';
import { SocialIcon } from './SocialLinks.jsx';

/** The only four contact channels shown as icons: support, WhatsApp, group, channel. */
export const CONTACT_CHANNELS = [
  {
    key: 'telegramContact',
    label: 'Telegram Support',
    url: socialLinks.telegramContact,
    hint: 'Chat with FUTURE XY support on Telegram',
  },
  {
    key: 'whatsapp',
    label: 'WhatsApp',
    url: socialLinks.whatsapp,
    hint: 'Chat with FUTURE XY on WhatsApp',
  },
  {
    key: 'telegramGroup',
    label: 'Telegram Group',
    url: socialLinks.telegramGroup,
    hint: 'Join the FUTURE XY Telegram group',
  },
  {
    key: 'telegramChannel',
    label: 'Telegram Channel',
    url: socialLinks.telegramChannel,
    hint: 'Follow FUTURE XY announcements on Telegram',
  },
];

/**
 * Contact icon row. Icons carry the brand mark, a short label and a native
 * tooltip; the aria-label spells out the destination and the new-tab behaviour.
 */
export function ContactIconLinks({ className = '', showLabels = true, keys, size = 18 }) {
  const channels = keys
    ? CONTACT_CHANNELS.filter((channel) => keys.includes(channel.key))
    : CONTACT_CHANNELS;

  return (
    <ul className={`contact-icons ${className}`.trim()}>
      {channels.map((channel) => (
        <li key={channel.key}>
          <a
            className="contact-icon"
            href={channel.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${channel.hint} (opens in a new tab)`}
            title={channel.hint}
          >
            <span className="contact-icon__glyph">
              <SocialIcon name={channel.key} size={size} />
            </span>
            {showLabels ? <span className="contact-icon__label">{channel.label}</span> : null}
          </a>
        </li>
      ))}
    </ul>
  );
}
