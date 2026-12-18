import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { Flower } from './flowers.jsx';
import { usePageVisibility } from './useSceneMotion.js';

/**
 * The personal message popup shared by the three demos.
 *
 * The gift object opens first, then this card appears over the softened scene.
 * The message is written with the recipient name, revealed line by line.
 * Escape, the close button, the backdrop and the "Continue" button all close
 * it; focus is trapped inside the card while it is open and returns to the
 * button that opened it afterwards. The node is rendered on <body> so no
 * scene transform can clip it.
 */
const SPARKS = Array.from({ length: 14 }, (_, index) => {
  const size = 3 + (index % 4) * 1.6;
  return {
    left: `${(index * 37 + 11) % 100}%`,
    top: `${(index * 53 + 17) % 100}%`,
    width: `${size}px`,
    height: `${size}px`,
    animationDelay: `${(index % 7) * 0.45}s`,
    animationDuration: `${3 + (index % 5) * 0.8}s`,
  };
});

const FLOWERS = {
  romantic: [
    { kind: 'rose', tone: 'blush', size: 78, delay: 0.28, rotate: -16 },
    { kind: 'blossom', tone: 'rose', size: 54, delay: 0.4, rotate: 18 },
    { kind: 'blossom', tone: 'rose', size: 46, delay: 0.5, rotate: 10 },
    { kind: 'rose', tone: 'rose', size: 84, delay: 0.34, rotate: 14 },
  ],
  birthday: [
    { kind: 'blossom', tone: 'blush', size: 78, delay: 0.28, rotate: -16 },
    { kind: 'daisy', tone: 'gold', size: 56, delay: 0.4, rotate: 18 },
    { kind: 'rose', tone: 'violet', size: 52, delay: 0.5, rotate: 10 },
    { kind: 'blossom', tone: 'rose', size: 82, delay: 0.34, rotate: 14 },
  ],
  christmas: [
    { kind: 'poinsettia', tone: 'poinsettia', size: 84, delay: 0.28, rotate: -14 },
    { kind: 'blossom', tone: 'snow', size: 56, delay: 0.4, rotate: 18 },
    { kind: 'blossom', tone: 'snow', size: 46, delay: 0.5, rotate: 10 },
    { kind: 'poinsettia', tone: 'poinsettia', size: 76, delay: 0.34, rotate: 12 },
  ],
};

export function GiftMessageModal({
  open,
  tone = 'romantic',
  eyebrow = 'A message for you',
  title,
  paragraphs = [],
  signature,
  photo = null,
  accent = null,
  closeLabel = 'Continue',
  onClose,
}) {
  const titleId = useId();
  const bodyId = useId();
  const cardRef = useRef(null);
  const closeRef = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const visible = usePageVisibility();

  const [rendered, setRendered] = useState(open);
  const [leaving, setLeaving] = useState(false);

  // Keep the card mounted for the short exit animation.
  useEffect(() => {
    if (open) {
      setRendered(true);
      setLeaving(false);
      return undefined;
    }
    if (!rendered) return undefined;
    setLeaving(true);
    const timer = window.setTimeout(() => {
      setRendered(false);
      setLeaving(false);
    }, 340);
    return () => window.clearTimeout(timer);
  }, [open, rendered]);

  useEffect(() => {
    if (!open) return undefined;

    const previousFocus = document.activeElement;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current?.();
        return;
      }
      if (event.key !== 'Tab' || !cardRef.current) return;
      const focusable = cardRef.current.querySelectorAll(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
      );
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusTimer = window.setTimeout(() => closeRef.current?.focus(), 90);

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
      window.clearTimeout(focusTimer);
      if (previousFocus && typeof previousFocus.focus === 'function' && document.contains(previousFocus)) {
        try {
          previousFocus.focus({ preventScroll: true });
        } catch {
          /* older browsers ignore the option */
        }
      }
    };
  }, [open]);

  if (!rendered || typeof document === 'undefined') return null;

  const flowers = FLOWERS[tone] ?? FLOWERS.romantic;

  return createPortal(
    <div
      className={`gift-modal gift-modal--${tone}${leaving ? ' is-leaving' : ''}${visible ? '' : ' is-paused'}`}
      style={accent ? { '--gm-accent': accent } : undefined}
    >
      <div className="gift-modal__backdrop" onClick={() => onCloseRef.current?.()} aria-hidden="true" />
      <div className="gift-modal__sparks" aria-hidden="true">
        {SPARKS.map((spark, index) => (
          <span key={index} style={spark} />
        ))}
      </div>

      <div
        className="gift-modal__card"
        ref={cardRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={bodyId}
      >
        {flowers.map((flower, index) => (
          <Flower
            key={index}
            {...flower}
            className={`gift-modal__flower gift-modal__flower--${index + 1}`}
          />
        ))}

        <button
          ref={closeRef}
          type="button"
          className="gift-modal__close"
          onClick={() => onCloseRef.current?.()}
          aria-label="Close message"
        >
          <X size={18} aria-hidden="true" />
        </button>

        <div className="gift-modal__content">
          <span className="gift-modal__eyebrow">{eyebrow}</span>
          <h2 className="gift-modal__title" id={titleId}>
            {title}
          </h2>
          <span className="gift-modal__rule" aria-hidden="true" />
          <div className="gift-modal__text" id={bodyId}>
            {paragraphs.map((paragraph, index) => (
              <p key={`${index}-${paragraph.slice(0, 12)}`} style={{ '--i': index }}>
                {paragraph}
              </p>
            ))}
          </div>
          {photo?.src ? (
            <figure className="gift-modal__photo">
              <img
                src={photo.src}
                alt={photo.alt || 'A personal photo for this gift'}
                loading="lazy"
                decoding="async"
                referrerPolicy={photo.src.startsWith('http') ? 'no-referrer' : undefined}
              />
            </figure>
          ) : null}
          {signature ? <p className="gift-modal__sign">{signature}</p> : null}
          <button type="button" className="gift-modal__continue" onClick={() => onCloseRef.current?.()}>
            {closeLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
