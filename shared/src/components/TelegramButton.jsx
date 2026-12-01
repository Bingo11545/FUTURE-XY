import { telegramLink, TELEGRAM_USERNAME } from '../constants/products.js';

const SendIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M21.5 3.5 2.8 10.2c-.8.3-.8 1.4 0 1.7l4.6 1.6 1.7 5.2c.3.8 1.3.9 1.8.3l2.6-3 4.5 3.2c.7.5 1.6.1 1.8-.7l3-13.3c.2-.9-.7-1.6-1.3-1.4Z"
      fill="currentColor"
      opacity="0.95"
    />
  </svg>
);

/**
 * Every Telegram call to action on the site uses this component, so the handle
 * and the message pre-fill stay in one place.
 */
export function TelegramButton({
  label = 'Contact Us on Telegram',
  message = '',
  variant = 'telegram',
  size = 'md',
  block = false,
  className = '',
  showHandle = false,
  onClick,
}) {
  return (
    <a
      className={`ui-btn ui-btn--${variant} ui-btn--${size}${block ? ' ui-btn--block' : ''} ${className}`.trim()}
      href={telegramLink(message)}
      target="_blank"
      rel="noreferrer noopener"
      onClick={onClick}
    >
      <SendIcon />
      {label}
      {showHandle ? <span className="ui-btn__meta">{TELEGRAM_USERNAME}</span> : null}
    </a>
  );
}
