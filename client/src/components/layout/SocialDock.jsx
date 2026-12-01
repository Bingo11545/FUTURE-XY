import { SocialIcon } from '@futurexy/shared';
import { useSiteSettings } from '../../app/providers/SettingsProvider.jsx';

export function SocialDock() {
  const { contact } = useSiteSettings();

  return (
    <div className="social-dock" aria-label="FUTURE XY contact">
      <a
        className="social-dock__btn social-dock__btn--telegram"
        href={contact.telegram}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Contact FUTURE XY on Telegram (opens in a new tab)"
        title="Telegram support"
      >
        <SocialIcon name="telegramContact" size={20} />
      </a>
      <a
        className="social-dock__btn social-dock__btn--whatsapp"
        href={contact.whatsapp}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with FUTURE XY on WhatsApp (opens in a new tab)"
        title="WhatsApp support"
      >
        <SocialIcon name="whatsapp" size={20} />
      </a>
    </div>
  );
}
