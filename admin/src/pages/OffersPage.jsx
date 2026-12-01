import { useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  ConfirmDialog,
  Input,
  Spinner,
  Textarea,
  formatBirr,
  formatDate,
} from '@futurexy/shared';
import { adminService } from '../services/adminService.js';
import { useApi } from '../hooks/useApi.js';
import { usePageMeta } from '../hooks/usePageMeta.js';
import { Editor, EditorSection } from '../components/ui/Editor.jsx';
import { emptyOffer, fromLines, toDateInput, toLines } from '../utils/forms.js';

export function OffersPage() {
  usePageMeta('Promotional Offers');

  const { data, loading, error, reload } = useApi(() => adminService.offers.list({ limit: 48 }), []);

  const [editing, setEditing] = useState(null);
  const [values, setValues] = useState(emptyOffer());
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [actionError, setActionError] = useState('');
  const [deleting, setDeleting] = useState(null);

  const offers = data?.data ?? [];

  const openCreate = () => {
    setValues(emptyOffer());
    setFormError('');
    setEditing({});
  };

  const openEdit = (offer) => {
    setValues({
      ...emptyOffer(),
      ...offer,
      price: offer.price ?? '',
      points: fromLines(offer.points),
      startsAt: toDateInput(offer.startsAt),
      expiresAt: toDateInput(offer.expiresAt),
    });
    setFormError('');
    setEditing(offer);
  };

  const update = (event) => {
    const { name, value, type, checked } = event.target;
    setValues((previous) => ({ ...previous, [name]: type === 'checkbox' ? checked : value }));
  };

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setFormError('');

    const payload = {
      title: values.title,
      subtitle: values.subtitle,
      description: values.description,
      badge: values.badge,
      price: values.price === '' ? null : Number(values.price),
      period: values.period,
      points: toLines(values.points),
      ctaLabel: values.ctaLabel,
      startsAt: values.startsAt || null,
      expiresAt: values.expiresAt || null,
      featured: Boolean(values.featured),
      isActive: Boolean(values.isActive),
      order: Number(values.order) || 0,
    };

    try {
      if (editing?._id) await adminService.offers.update(editing._id, payload);
      else await adminService.offers.create(payload);
      setEditing(null);
      reload();
    } catch (requestError) {
      setFormError(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (offer) => {
    setActionError('');
    try {
      await adminService.offers.update(offer._id, { isActive: !offer.isActive });
      reload();
    } catch (requestError) {
      setActionError(requestError.message);
    }
  };

  const toggleFeatured = async (offer) => {
    setActionError('');
    try {
      await adminService.offers.update(offer._id, { featured: !offer.featured });
      reload();
    } catch (requestError) {
      setActionError(requestError.message);
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    try {
      await adminService.offers.remove(deleting._id);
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
          <h1 className="page-title">Promotional Offers</h1>
          <p className="page-subtitle">Bundles and campaigns shown on the products page and homepage.</p>
        </div>
        <Button size="sm" onClick={openCreate}>
          New offer
        </Button>
      </div>

      {actionError ? <Alert tone="error">{actionError}</Alert> : null}

      <section className="panel">
        {loading ? (
          <Spinner label="Loading offers…" />
        ) : error ? (
          <p className="table__empty">{error.message}</p>
        ) : offers.length === 0 ? (
          <p className="table__empty">No offers yet.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Offer</th>
                  <th>Price</th>
                  <th>Expires</th>
                  <th>State</th>
                  <th aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {offers.map((offer) => (
                  <tr key={offer._id}>
                    <td>
                      <span className="table__strong">{offer.title}</span>
                      <div style={{ fontSize: '0.7rem' }}>{offer.subtitle}</div>
                    </td>
                    <td>{offer.price === null ? 'Contact' : formatBirr(offer.price)}{offer.period ? ` / ${offer.period}` : ''}</td>
                    <td>{offer.expiresAt ? formatDate(offer.expiresAt) : 'No end date'}</td>
                    <td>
                      <div className="row" style={{ gap: 6 }}>
                        <Badge tone={offer.isActive ? 'success' : 'neutral'}>
                          {offer.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                        {offer.featured ? <Badge tone="accent">Featured</Badge> : null}
                      </div>
                    </td>
                    <td>
                      <div className="table__actions">
                        <Button size="sm" variant="ghost" onClick={() => toggleFeatured(offer)}>
                          {offer.featured ? 'Unfeature' : 'Feature'}
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => toggleActive(offer)}>
                          {offer.isActive ? 'Deactivate' : 'Activate'}
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => openEdit(offer)}>
                          Edit
                        </Button>
                        <Button size="sm" variant="danger" onClick={() => setDeleting(offer)}>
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
        title={editing?._id ? `Edit ${editing.title}` : 'New promotional offer'}
        onClose={() => setEditing(null)}
        onSubmit={save}
        submitting={saving}
        error={formError}
      >
        <EditorSection title="Offer">
          <Input id="title" name="title" label="Title" required value={values.title} onChange={update} />
          <Input id="subtitle" name="subtitle" label="Subtitle" value={values.subtitle} onChange={update} />
          <Textarea id="description" name="description" label="Description" rows={3} value={values.description} onChange={update} />
          <div className="editor-grid">
            <Input id="badge" name="badge" label="Badge" hint="e.g. Bundle" value={values.badge} onChange={update} />
            <Input id="price" name="price" type="number" min="0" label="Price (ETB)" value={values.price ?? ''} onChange={update} />
            <Input id="period" name="period" label="Period" hint="e.g. month" value={values.period} onChange={update} />
            <Input id="order" name="order" type="number" label="Sort order" value={values.order ?? 0} onChange={update} />
          </div>
          <Textarea id="points" name="points" label="Promotional points (one per line)" rows={4} value={values.points} onChange={update} />
        </EditorSection>

        <EditorSection title="Schedule & visibility">
          <div className="editor-grid">
            <Input id="startsAt" name="startsAt" type="date" label="Starts" value={values.startsAt} onChange={update} />
            <Input id="expiresAt" name="expiresAt" type="date" label="Expires" value={values.expiresAt} onChange={update} />
            <label className="check" style={{ alignSelf: 'end' }}>
              <input type="checkbox" name="isActive" checked={values.isActive} onChange={update} />
              Active
            </label>
            <label className="check" style={{ alignSelf: 'end' }}>
              <input type="checkbox" name="featured" checked={values.featured} onChange={update} />
              Featured
            </label>
          </div>
        </EditorSection>
      </Editor>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete offer?"
        description={`“${deleting?.title ?? ''}” will be removed permanently.`}
        confirmLabel="Delete"
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />
    </>
  );
}
