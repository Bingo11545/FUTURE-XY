import { TelegramChannelButton, TelegramGroupButton } from '@futurexy/shared';
import { useSiteSettings } from '../../app/providers/SettingsProvider.jsx';

export function CommunitySection() {
  const { socialLinks } = useSiteSettings();

  const group = socialLinks.find((link) => link.key === 'telegramGroup');
  const channel = socialLinks.find((link) => link.key === 'telegramChannel');

  if (!group && !channel) return null;

  return (
    <section className="section section--bordered community" aria-labelledby="community-title">
      <div className="container">
        <div className="community__inner">
          <div>
            <span className="eyebrow">Community</span>
            <h2 className="section__title" id="community-title">
              Join the FUTURE XY Community
            </h2>
            <p className="section__lead" style={{ marginTop: 14 }}>
              Technology updates, service announcements, special offers and new products — posted in
              one place, without the noise.
            </p>
          </div>

          <div className="community__actions">
            <div className="community__buttons">
              <TelegramGroupButton label="Join Telegram Group" />
              <TelegramChannelButton label="Follow Telegram Channel" />
            </div>
            <p className="form-note">
              Community channels are for announcements. For an order or a quote, use the support
              links in the footer.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
