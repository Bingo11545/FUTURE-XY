import { Spinner } from './Spinner';

const VARIANTS = ['primary', 'secondary', 'ghost', 'danger'];
const SIZES = ['sm', 'md', 'lg'];

/**
 * The only button in the system. Pass `as={Link}` (or any component) with `to`
 * to render a link that looks identical.
 */
export function Button({
  as: Tag = 'button',
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  className = '',
  type = 'button',
  children,
  ...rest
}) {
  const variantClass = VARIANTS.includes(variant) ? variant : 'primary';
  const sizeClass = SIZES.includes(size) ? size : 'md';
  const classes = ['ui-btn', `ui-btn--${variantClass}`, `ui-btn--${sizeClass}`, className]
    .filter(Boolean)
    .join(' ');

  const isNativeButton = Tag === 'button';

  return (
    <Tag
      className={classes}
      type={isNativeButton ? type : undefined}
      disabled={isNativeButton ? disabled || loading : undefined}
      aria-disabled={!isNativeButton && (disabled || loading) ? 'true' : undefined}
      {...rest}
    >
      {loading ? <Spinner size="sm" /> : null}
      {children}
    </Tag>
  );
}
