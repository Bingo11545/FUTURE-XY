import { useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  ConfirmDialog,
  Input,
  PUBLISH_STATUSES,
  SERVICE_CATEGORIES,
  SERVICE_ICONS,
  Select,
  STATUS_LABELS,
  STATUS_TONES,
  Spinner,
  Textarea,
  formatBirr,
} from '@futurexy/shared';
import { adminService } from '../services/adminService.js';
import { useApi } from '../hooks/useApi.js';
import { usePageMeta } from '../hooks/usePageMeta.js';
import { Editor, EditorSection } from '../components/ui/Editor.jsx';
import { emptyService, fromLines, toLines } from '../utils/forms.js';

const iconOptions = SERVICE_ICONS.map((icon) => ({ value: icon, label: icon }));
const categoryOptions = SERVICE_CATEGORIES.map((category) => ({ value: category, label: category }));

export function ServicesPage() {
  usePageMeta('Digital Services');

  const { data, loading, error, reload } = useApi(
    () => adminService.services.list({ limit: 48 }),
    [],
  );

  const [editing, setEditing] = useState(null);
  const [values, setValues] = useState(emptyService());
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [actionError, setActionError] = useState('');
  const [deleting, setDeleting] = useState(null);

  const services = data?.data ?? [];

  const openCreate = () => {
    setValues(emptyService());
    setFormError('');
    setEditing({});
  };

  const openEdit = (service) => {
    setValues({
      ...emptyService(),
      ...service,
      features: fromLines(service.features),
      benefits: fromLines(service.benefits),
      startingPrice: service.startingPrice ?? '',
    });
    setFormError('');
    setEditing(service);
  };

  const update = (event) => {
    const { name, value } = event.target;
    setValues((previous) => ({ ...previous, [name]: value }));
  };

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setFormError('');

    const payload = {
      title: values.title,
      slug: values.slug || undefined,
      summary: values.summary,
      content: values.content,
      icon: values.icon,
      category: values.category,
      features: toLines(values.features),
      benefits: toLines(values.benefits),
      startingPrice: values.startingPrice === '' ? null : Number(values.startingPrice),
      seoTitle: values.seoTitle,
      seoDescription: values.seoDescription,
      status: values.status,
      order: Number(values.order) || 0,
    };

    try {
      if (editing?._id) await adminService.services.update(editing._id, payload);
      else await adminService.services.create(payload);
      setEditing(null);
      reload();
    } catch (requestError) {
      setFormError(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (service) => {
    setActionError('');
    try {
      await adminService.services.update(service._id, {
        status: service.status === 'published' ? 'draft' : 'published',
      });
      reload();
    } catch (requestError) {
      setActionError(requestError.message);
    }
  };

  const move = async (index, direction) => {
    const next = [...services];
    const target = index + direction;
    if (target < 0 || target >= next.length) return;

    [next[index], next[target]] = [next[target], next[index]];
    setActionError('');
    try {
      await adminService.services.reorder(next.map((item) => item._id));
      reload();
    } catch (requestError) {
      setActionError(requestError.message);
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    try {
      await adminService.services.remove(deleting._id);
      setDeleting(null);
      reload();
    } catch (requestError) {
      setActionError(requestError.message);
      setDeleting(null);
    }
  };

  return (
    <>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <div>
          <h1 className="page-title">Digital Services</h1>
          <p className="page-subtitle">Division A catalog — content, pricing and visibility.</p>
        </div>
        <Button size="sm" onClick={openCreate}>
          New service
        </Button>
      </div>

      {actionError ? <Alert tone="error">{actionError}</Alert> : null}

      <section className="panel">
        {loading ? (
          <Spinner label="Loading services…" />
        ) : error ? (
          <p className="table__empty">{error.message}</p>
        ) : services.length === 0 ? (
          <p className="table__empty">No services yet. Create the first one.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Service</th>
                  <th>Category</th>
                  <th>From</th>
                  <th>Status</th>
                  <th aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {services.map((service, index) => (
                  <tr key={service._id}>
                    <td>
                      <div className="row" style={{ gap: 4 }}>
                        <button type="button" className="icon-btn" aria-label="Move up" onClick={() => move(index, -1)} disabled={index === 0}>
                          ↑
                        </button>
                        <button type="button" className="icon-btn" aria-label="Move down" onClick={() => move(index, 1)} disabled={index === services.length - 1}>
                          ↓
                        </button>
                      </div>
                    </td>
                    <td>
                      <span className="table__strong">{service.title}</span>
                      <div style={{ fontSize: '0.7rem', color: 'var(--color-text-dim)' }}>/{service.slug}</div>
                    </td>
                    <td>{service.category}</td>
                    <td>{service.startingPrice ? formatBirr(service.startingPrice) : '—'}</td>
                    <td>
                      <Badge tone={STATUS_TONES[service.status]}>{STATUS_LABELS[service.status]}</Badge>
                    </td>
                    <td>
                      <div className="table__actions">
                        <Button size="sm" variant="ghost" onClick={() => toggleStatus(service)}>
                          {service.status === 'published' ? 'Unpublish' : 'Publish'}
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => openEdit(service)}>
                          Edit
                        </Button>
                        <Button size="sm" variant="danger" onClick={() => setDeleting(service)}>
                          Delete
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Editor
        open={Boolean(editing)}
        title={editing?._id ? `Edit ${editing.title}` : 'New service'}
        onClose={() => setEditing(null)}
        onSubmit={save}
        submitting={saving}
        error={formError}
      >
        <EditorSection title="Basics">
          <div className="editor-grid">
            <Input id="title" name="title" label="Name" required value={values.title} onChange={update} />
            <Input id="slug" name="slug" label="Slug" hint="Leave blank to generate" value={values.slug ?? ''} onChange={update} />
            <Select id="category" name="category" label="Category" options={categoryOptions} value={values.category} onChange={update} />
            <Select id="icon" name="icon" label="Icon" options={iconOptions} value={values.icon} onChange={update} />
          </div>
          <div className="editor-grid">
            <Select
              id="status"
              name="status"
              label="Status"
              options={PUBLISH_STATUSES.map((value) => ({ value, label: STATUS_LABELS[value] }))}
              value={values.status}
              onChange={update}
            />
            <Input id="startingPrice" name="startingPrice" type="number" min="0" label="Starting price (ETB)" value={values.startingPrice ?? ''} onChange={update} />
            <Input id="order" name="order" type="number" label="Sort order" value={values.order ?? 0} onChange={update} />
          </div>
          <Textarea id="summary" name="summary" label="Short description" required rows={2} value={values.summary} onChange={update} />
          <Textarea id="content" name="content" label="Full description" rows={4} value={values.content} onChange={update} />
        </EditorSection>

        <EditorSection title="Details">
          <Textarea id="features" name="features" label="Features (one per line)" rows={4} value={values.features} onChange={update} />
          <Textarea id="benefits" name="benefits" label="Benefits (one per line)" rows={3} value={values.benefits} onChange={update} />
        </EditorSection>

        <EditorSection title="SEO">
          <Input id="seoTitle" name="seoTitle" label="SEO title" value={values.seoTitle ?? ''} onChange={update} />
          <Textarea id="seoDescription" name="seoDescription" label="SEO description" rows={2} value={values.seoDescription ?? ''} onChange={update} />
        </EditorSection>
      </Editor>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete service?"
        description={`“${deleting?.title ?? ''}” will be removed permanently.`}
        confirmLabel="Delete"
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />
    </>
  );
}
