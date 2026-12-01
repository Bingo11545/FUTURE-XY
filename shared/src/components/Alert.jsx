const TONES = ['info', 'success', 'warning', 'error'];

export function Alert({ tone = 'info', title, className = '', children }) {
  const toneClass = TONES.includes(tone) ? tone : 'info';

  return (
    <div
      className={`ui-alert ui-alert--${toneClass} ${className}`.trim()}
      role={tone === 'error' ? 'alert' : 'status'}
    >
      <div>
        {title ? <strong style={{ display: 'block', marginBottom: 2 }}>{title}</strong> : null}
        {children}
      </div>
    </div>
  );
}
