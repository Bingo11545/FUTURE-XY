import { useId } from 'react';
import { Alert, Button, Modal, Spinner } from '@futurexy/shared';

/** Modal + form shell shared by the service, product and offer editors. */
export function Editor({ open, title, onClose, onSubmit, submitting, error, submitLabel = 'Save', children }) {
  const formId = useId();

  return (
    <Modal
      open={open}
      title={title}
      onClose={onClose}
      size={780}
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" form={formId} size="sm" loading={submitting}>
            {submitLabel}
          </Button>
        </>
      }
    >
      {submitting && !error ? <Spinner label="Saving…" /> : null}
      {error ? <Alert tone="error">{error}</Alert> : null}

      <form id={formId} className="editor-form" onSubmit={onSubmit} noValidate>
        {children}
      </form>
    </Modal>
  );
}

export function EditorSection({ title, children }) {
  return (
    <fieldset className="editor-section">
      <legend>{title}</legend>
      {children}
    </fieldset>
  );
}
