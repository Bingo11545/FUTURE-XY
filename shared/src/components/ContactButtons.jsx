import { socialLinks } from '../constants/socialLinks.js';
import { SocialIcon } from './SocialLinks.jsx';

/**
 * Support and community have their own components on purpose: support is a
 * direct conversation, the group and channel are broadcast destinations.
 */
function LinkButton({ url, label, icon, variant, size = 'md', block = false, className = '' }) {
  return (
    <a
      className={`ui-btn ui-btn--${variant} ui-btn--${size}${block ? ' ui-btn--block' : ''} ${className}`.trim()}
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${label} (opens in a new tab)`}
    >
      <SocialIcon name={icon} size={15} />
      {label}
    </a>
  );
}

export function WhatsAppButton({ label = 'Chat on WhatsApp', size = 'md', block = false, className = '' }) {
  return (
    <LinkButton
      url={socialLinks.whatsapp}
      label={label}
      icon="whatsapp"
      variant="whatsapp"
      size={size}
      block={block}
      className={className}
    />
  );
}

export function TelegramGroupButton({ label = 'Join Our Community', size = 'md', block = false, className = '' }) {
  return (
    <LinkButton
      url={socialLinks.telegramGroup}
      label={label}
      icon="telegramGroup"
      variant="secondary"
      size={size}
      block={block}
      className={className}
    />
  );
}

export function TelegramChannelButton({ label = 'Follow Our Updates', size = 'md', block = false, className = '' }) {
  return (
    <LinkButton
      url={socialLinks.telegramChannel}
      label={label}
      icon="telegramChannel"
      variant="secondary"
      size={size}
      block={block}
      className={className}
    />
  );
}

/** Telegram + WhatsApp support pair, used on content pages. */
export function SupportButtons({ block = false, size = 'md', className = '' }) {
  return (
    <div className={`contact-pair ${className}`.trim()}>
      <LinkButton
        url={socialLinks.telegramContact}
        label="Contact on Telegram"
        icon="telegramContact"
        variant="telegram"
        size={size}
        block={block}
      />
      <LinkButton
        url={socialLinks.whatsapp}
        label="Chat on WhatsApp"
        icon="whatsapp"
        variant="whatsapp"
        size={size}
        block={block}
      />
    </div>
  );
}
