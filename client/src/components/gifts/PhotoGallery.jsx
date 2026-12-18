import { useState } from 'react';

/**
 * Photo gallery used by the three demos. Images are real WebP files with
 * width and height set (no layout shift) and lazy loading below the fold.
 */
export function PhotoGallery({ photos, title, tone = 'birthday' }) {
  const [openIndex, setOpenIndex] = useState(null);
  const active = openIndex === null ? null : photos[openIndex];

  return (
    <section className={`gift-gallery gift-gallery--${tone}`} aria-labelledby={`gallery-${tone}`}>
      <h2 className="gift-gallery__title" id={`gallery-${tone}`}>
        {title}
      </h2>

      <div className="gift-gallery__grid">
        {photos.map((photo, index) => (
          <figure className="gift-gallery__item" key={photo.src}>
            <button
              type="button"
              className="gift-gallery__button"
              onClick={() => setOpenIndex(index)}
              aria-label={`View photo: ${photo.alt}`}
            >
              <img
                src={photo.src}
                alt={photo.alt}
                width="1000"
                height="750"
                loading="lazy"
                decoding="async"
              />
            </button>
            <figcaption>{photo.caption}</figcaption>
          </figure>
        ))}
      </div>

      {active ? (
        <div
          className="gift-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={active.alt}
          onClick={() => setOpenIndex(null)}
        >
          <img src={active.src} alt={active.alt} width="1000" height="750" />
          <button type="button" className="gift-lightbox__close" onClick={() => setOpenIndex(null)}>
            Close photo
          </button>
        </div>
      ) : null}
    </section>
  );
}
