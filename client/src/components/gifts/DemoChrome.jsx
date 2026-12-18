import { Link } from 'react-router-dom';
import { ArrowLeft, Pause, Play, VolumeX } from 'lucide-react';

/**
 * Fixed header shared by the demos: a way back to the FUTURE XY showcase and
 * the music control. The music button never autoplays; it explains the block
 * when the browser cannot start audio. `allowMusic={false}` (from `?music=off`)
 * hides the control for gifts that should stay silent.
 */
export function DemoChrome({ demo, music, tone = 'birthday', allowMusic = true }) {
  const { playing, toggle, error, supported } = music;

  return (
    <>
      <div className={`gift-demo-bar gift-demo-bar--${tone}`}>
        <Link className="gift-demo-bar__back" to="/services/digital-gifts">
          <ArrowLeft size={15} aria-hidden="true" />
          <span>FUTURE XY gifts</span>
        </Link>

        <div className="gift-demo-bar__actions">
          <span className="gift-demo-bar__tag">Live demo</span>
          {allowMusic ? (
            <button
              type="button"
              className={`gift-music${playing ? ' is-playing' : ''}`}
              onClick={toggle}
              aria-pressed={playing}
              aria-label={playing ? 'Pause background music' : 'Play background music'}
              title={supported ? undefined : 'This browser cannot play music'}
            >
              {supported ? (
                playing ? (
                  <Pause size={15} aria-hidden="true" />
                ) : (
                  <Play size={15} aria-hidden="true" />
                )
              ) : (
                <VolumeX size={15} aria-hidden="true" />
              )}
              <span>{playing ? 'Music on' : 'Music off'}</span>
            </button>
          ) : null}
        </div>
      </div>

      {allowMusic && error ? (
        <p className="gift-music__note" role="status">
          {error}
        </p>
      ) : null}

      <Link className="gift-demo-customize" to={`/services/digital-gifts?demo=${demo.slug}#order`}>
        Customize this gift
      </Link>
    </>
  );
}
