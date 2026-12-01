/**
 * Form primitives. The wrapper owns the label, hint and error wiring so every
 * form in the site and dashboard is accessible by default.
 */
export function Field({ id, label, error, hint, required = false, children, className = '' }) {
  const errorId = error ? `${id}-error` : undefined;
  const hintId = hint && !error ? `${id}-hint` : undefined;

  return (
    <div className={`ui-field ${className}`.trim()}>
      <label className="ui-field__label" htmlFor={id}>
        {label}
        {required ? (
          <span className="ui-field__required" aria-hidden="true">
            *
          </span>
        ) : null}
      </label>

      {typeof children === 'function'
        ? children({ id, invalid: Boolean(error), describedBy: errorId ?? hintId })
        : children}

      {hint && !error ? (
        <span className="ui-field__hint" id={hintId}>
          {hint}
        </span>
      ) : null}
      {error ? (
        <span className="ui-field__error" id={errorId} role="alert">
          {error}
        </span>
      ) : null}
    </div>
  );
}

export function Input({ id, error, hint, label, required, className = '', ...rest }) {
  return (
    <Field id={id} label={label} error={error} hint={hint} required={required}>
      {({ invalid, describedBy }) => (
        <input
          id={id}
          className={`ui-input ${className}`.trim()}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          {...rest}
        />
      )}
    </Field>
  );
}

export function Textarea({ id, error, hint, label, required, className = '', ...rest }) {
  return (
    <Field id={id} label={label} error={error} hint={hint} required={required}>
      {({ invalid, describedBy }) => (
        <textarea
          id={id}
          className={`ui-textarea ${className}`.trim()}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          {...rest}
        />
      )}
    </Field>
  );
}

export function Select({ id, error, hint, label, required, options = [], placeholder, className = '', children, ...rest }) {
  return (
    <Field id={id} label={label} error={error} hint={hint} required={required}>
      {({ invalid, describedBy }) => (
        <select
          id={id}
          className={`ui-select ${className}`.trim()}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          {...rest}
        >
          {placeholder ? <option value="">{placeholder}</option> : null}
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
          {children}
        </select>
      )}
    </Field>
  );
}
