const TONES = ['neutral', 'accent', 'success', 'warning', 'danger'];

export function Badge({ tone = 'neutral', className = '', children, ...rest }) {
  const toneClass = TONES.includes(tone) ? tone : 'neutral';

  return (
    <span className={`ui-badge ${toneClass !== 'neutral' ? `ui-badge--${toneClass}` : ''} ${className}`.trim()} {...rest}>
      {children}
    </span>
  );
}
