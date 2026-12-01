const SIZES = ['sm', 'md', 'lg'];

export function Spinner({ size = 'md', label, className = '' }) {
  const sizeClass = SIZES.includes(size) ? size : 'md';
  const spinner = <span className={`ui-spinner ui-spinner--${sizeClass} ${className}`.trim()} aria-hidden="true" />;

  if (!label) return spinner;

  return (
    <span className="ui-spinner-wrap" role="status">
      {spinner}
      {label}
    </span>
  );
}
