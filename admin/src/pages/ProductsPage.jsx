import { useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  ConfirmDialog,
  Input,
  PRODUCT_AVAILABILITY,
  PRODUCT_CATEGORIES,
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
import { emptyPackage, emptyProduct, fromLines, toLines } from '../utils/forms.js';

const categoryOptions = PRODUCT_CATEGORIES.map((value) => ({ value, label: value }));
const availabilityOptions = PRODUCT_AVAILABILITY.map((item) => ({ value: item.value, label: item.label }));

export function ProductsPage() {
  usePageMeta('Digital Products');

  const { data, loading, error, reload } = useApi(() => adminService.products.list({ limit: 48 }), []);

  const [editing, setEditing] = useState(null);
  const [values, setValues] = useState(emptyProduct());
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [actionError, setActionError] = useState('');
  const [deleting, setDeleting] = useState(null);

  const products = data?.data ?? [];

  const openCreate = () => {
    setValues(emptyProduct());
    setFormError('');
    setEditing({});
  };

  const openEdit = (product) => {
    setValues({
      ...emptyProduct(),
      ...product,
      features: fromLines(product.features),
      benefits: fromLines(product.benefits),
      priceFrom: product.priceFrom ?? '',
      packages: (product.packages ?? []).map((item) => ({
        label: item.label,
        price: item.price ?? '',
        duration: item.duration ?? '',
        description: item.description ?? '',
        isDefault: Boolean(item.isDefault),
        isActive: item.isActive !== false,
      })),
    });
    setFormError('');
    setEditing(product);
  };

  const update = (event) => {
    const { name, value, type, checked } = event.target;
    setValues((previous) => ({ ...previous, [name]: type === 'checkbox' ? checked : value }));
  };

  const updatePackage = (index, field, value) => {
    setValues((previous) => ({
      ...previous,
      packages: previous.packages.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [field]: value } : item,
      ),
    }));
  };

  const addPackage = () => {
    setValues((previous) => ({ ...previous, packages: [...previous.packages, emptyPackage()] }));
  };

  const removePackage = (index) => {
    setValues((previous) => ({
      ...previous,
      packages: previous.packages.filter((_, itemIndex) => itemIndex !== index),
    }));
  };

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setFormError('');

    const payload = {
      name: values.name,
      slug: values.slug || undefined,
      category: values.category,
      icon: values.icon,
      shortDescription: values.shortDescription,
      description: values.description,
      highlight: values.highlight,
      image: values.image,
      features: toLines(values.features),
      benefits: toLines(values.benefits),
      priceFrom: values.priceFrom === '' ? null : Number(values.priceFrom),
      availability: values.availability,
      deliveryInfo: values.deliveryInfo,
      terms: values.terms,
      featured: Boolean(values.featured),
      status: values.status,
      order: Number(values.order) || 0,
      seoTitle: values.seoTitle,
      seoDescription: values.seoDescription,
      packages: values.packages
        .filter((item) => item.label.trim() !== '')
        .map((item) => ({
          label: item.label,
          price: item.price === '' ? null : Number(item.price),
          duration: item.duration,
          description: item.description,
          isDefault: Boolean(item.isDefault),
          isActive: item.isActive !== false,
        })),
    };

    try {
      if (editing?._id) await adminService.products.update(editing._id, payload);
      else await adminService.products.create(payload);
      setEditing(null);
      reload();
    } catch (requestError) {
      setFormError(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (product) => {
    setActionError('');
    try {
      await adminService.products.update(product._id, {
        status: product.status === 'published' ? 'draft' : 'published',
      });
      reload();
    } catch (requestError) {
      setActionError(requestError.message);
    }
  };

  const toggleFeatured = async (product) => {
    setActionError('');
    try {
      await adminService.products.update(product._id, { featured: !product.featured });
      reload();
    } catch (requestError) {
      setActionError(requestError.message);
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    try {
      await adminService.products.remove(deleting._id);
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
          <h1 className="page-title">Digital Products</h1>
          <p className="page-subtitle">Subscriptions, coins and bundles — all prices are stored here.</p>
        </div>
        <Button size="sm" onClick={openCreate}>
          New product
        </Button>
      </div>

      {actionError ? <Alert tone="error">{actionError}</Alert> : null}

      <section className="panel">
        {loading ? (
          <Spinner label="Loading products…" />
        ) : error ? (
          <p className="table__empty">{error.message}</p>
        ) : products.length === 0 ? (
          <p className="table__empty">No products yet. Create the first one.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Packages</th>
                  <th>From</th>
                  <th>Availability</th>
                  <th>Status</th>
                  <th aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {products.map((product) => (
                  <tr key={product._id}>
                    <td>
                      <span className="table__strong">{product.name}</span>
                      <div style={{ fontSize: '0.7rem', color: 'var(--color-text-dim)' }}>
                        /{product.slug} {product.featured ? '· featured' : ''}
                      </div>
                    </td>
                    <td>{product.category}</td>
                    <td>{product.packages?.length ?? 0}</td>
                    <td>{product.priceFrom ? formatBirr(product.priceFrom) : product.packages?.[0]?.price ? formatBirr(product.packages[0].price) : 'Contact'}</td>
                    <td>{PRODUCT_AVAILABILITY.find((item) => item.value === product.availability)?.label ?? product.availability}</td>
                    <td>
                      <Badge tone={STATUS_TONES[product.status]}>{STATUS_LABELS[product.status]}</Badge>
                    </td>
                    <td>
                      <div className="table__actions">
                        <Button size="sm" variant="ghost" onClick={() => toggleFeatured(product)}>
                          {product.featured ? 'Unfeature' : 'Feature'}
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => toggleStatus(product)}>
                          {product.status === 'published' ? 'Unpublish' : 'Publish'}
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => openEdit(product)}>
                          Edit
                        </Button>
                        <Button size="sm" variant="danger" onClick={() => setDeleting(product)}>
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
        title={editing?._id ? `Edit ${editing.name}` : 'New digital product'}
        onClose={() => setEditing(null)}
        onSubmit={save}
        submitting={saving}
        error={formError}
      >
        <EditorSection title="Basics">
          <div className="editor-grid">
            <Input id="name" name="name" label="Name" required value={values.name} onChange={update} />
            <Input id="slug" name="slug" label="Slug" hint="Leave blank to generate" value={values.slug ?? ''} onChange={update} />
            <Select id="category" name="category" label="Category" options={categoryOptions} value={values.category} onChange={update} />
            <Input id="icon" name="icon" label="Icon key" hint="send, star, music, globe, package" value={values.icon} onChange={update} />
            <Select id="availability" name="availability" label="Availability" options={availabilityOptions} value={values.availability} onChange={update} />
            <Input id="image" name="image" label="Image URL" hint="Optional; icon is used when empty" value={values.image} onChange={update} />
          </div>
          <Textarea id="shortDescription" name="shortDescription" label="Short description" required rows={2} value={values.shortDescription} onChange={update} />
          <Textarea id="description" name="description" label="Full description" rows={4} value={values.description} onChange={update} />
          <Input id="highlight" name="highlight" label="Promo headline" hint="Shown above the description, e.g. the Amharic TikTok line" value={values.highlight} onChange={update} />
        </EditorSection>

        <EditorSection title="Packages & pricing (ETB)">
          <div className="package-editor">
            {values.packages.map((item, index) => (
              <div className="package-editor__row" key={index}>
                <Input id={`pkg-label-${index}`} label="Label" value={item.label} onChange={(event) => updatePackage(index, 'label', event.target.value)} />
                <Input id={`pkg-price-${index}`} label="Price (ETB)" type="number" min="0" placeholder="Blank = contact" value={item.price} onChange={(event) => updatePackage(index, 'price', event.target.value)} />
                <Input id={`pkg-duration-${index}`} label="Duration" placeholder="1 month" value={item.duration} onChange={(event) => updatePackage(index, 'duration', event.target.value)} />
                <div className="package-editor__actions">
                  <label className="check">
                    <input type="checkbox" checked={item.isActive !== false} onChange={(event) => updatePackage(index, 'isActive', event.target.checked)} />
                    Active
                  </label>
                  <Button size="sm" variant="danger" onClick={() => removePackage(index)}>
                    Remove
                  </Button>
                </div>
              </div>
            ))}
            <Button size="sm" variant="secondary" onClick={addPackage}>
              Add package
            </Button>
          </div>
          <Input id="priceFrom" name="priceFrom" type="number" min="0" label="Price from (ETB)" hint="Used on cards when no package price is set" value={values.priceFrom ?? ''} onChange={update} />
        </EditorSection>

        <EditorSection title="Delivery, terms & content">
          <Textarea id="deliveryInfo" name="deliveryInfo" label="Delivery information" rows={3} value={values.deliveryInfo} onChange={update} />
          <Textarea id="terms" name="terms" label="Terms & conditions" rows={4} value={values.terms} onChange={update} />
          <Textarea id="features" name="features" label="Features (one per line)" rows={4} value={values.features} onChange={update} />
          <Textarea id="benefits" name="benefits" label="Benefits (one per line)" rows={3} value={values.benefits} onChange={update} />
        </EditorSection>

        <EditorSection title="Visibility & SEO">
          <div className="editor-grid">
            <Select
              id="status"
              name="status"
              label="Status"
              options={[{ value: 'draft', label: 'Draft' }, { value: 'published', label: 'Published' }]}
              value={values.status}
              onChange={update}
            />
            <Input id="order" name="order" type="number" label="Sort order" value={values.order ?? 0} onChange={update} />
            <label className="check" style={{ alignSelf: 'end' }}>
              <input type="checkbox" name="featured" checked={values.featured} onChange={update} />
              Featured on homepage
            </label>
          </div>
          <Input id="seoTitle" name="seoTitle" label="SEO title" value={values.seoTitle ?? ''} onChange={update} />
          <Textarea id="seoDescription" name="seoDescription" label="SEO description" rows={2} value={values.seoDescription ?? ''} onChange={update} />
        </EditorSection>
      </Editor>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete product?"
        description={`“${deleting?.name ?? ''}” will be removed permanently. Existing orders keep their record.`}
        confirmLabel="Delete"
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />
    </>
  );
}
