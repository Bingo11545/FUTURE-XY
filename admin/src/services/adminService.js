import { api } from './api.js';

const toQuery = (params = {}) => {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') search.set(key, String(value));
  });
  const query = search.toString();
  return query ? `?${query}` : '';
};

const resource = (path) => ({
  list: (params) => api.get(`${path}${toQuery(params)}`),
  create: (data) => api.post(path, data),
  update: (id, data) => api.put(`${path}/${id}`, data),
  remove: (id) => api.delete(`${path}/${id}`),
});

export const adminService = {
  dashboard: () => api.get('/admin/dashboard'),

  services: {
    ...resource('/admin/services'),
    reorder: (ids) => api.patch('/admin/services/reorder', { ids }),
  },
  products: resource('/admin/products'),
  offers: resource('/admin/offers'),
  settings: {
    get: () => api.get('/admin/settings'),
    update: (data) => api.put('/admin/settings', data),
  },
  orders: {
    list: (params) => api.get(`/admin/orders${toQuery(params)}`),
    get: (id) => api.get(`/admin/orders/${id}`),
    update: (id, data) => api.patch(`/admin/orders/${id}`, data),
  },
  messages: {
    list: (params) => api.get(`/admin/messages${toQuery(params)}`),
    update: (id, data) => api.patch(`/admin/messages/${id}`, data),
  },
  security: {
    overview: (options) => api.get('/admin/security/overview', options),
    events: (params) => api.get(`/admin/security/events${toQuery(params)}`),
    event: (id) => api.get(`/admin/security/events/${id}`),
    handleEvent: (id, note) => api.patch(`/admin/security/events/${id}`, { note }),
    blocks: (params) => api.get(`/admin/security/blocks${toQuery({ ...params, kind: 'block' })}`),
    trusted: (params) => api.get(`/admin/security/trusted${toQuery({ ...params, kind: 'trust' })}`),
    block: (data) => api.post('/admin/security/blocks', data),
    trust: (data) => api.post('/admin/security/trusted', data),
    updateRule: (id, data) => api.patch(`/admin/security/blocks/${id}`, data),
    removeRule: (id, kind = 'block') =>
      api.delete(`/admin/security/${kind === 'trust' ? 'trusted' : 'blocks'}/${id}`),
    blockVisitor: (data) => api.post('/admin/security/block-visitor', data),
    ipDetail: (ip) => api.get(`/admin/security/ip/${encodeURIComponent(ip)}`),
    sessions: (params) => api.get(`/admin/security/sessions${toQuery(params)}`),
    revokeSession: (id) => api.delete(`/admin/security/sessions/${id}`),
    revokeOthers: () => api.post('/admin/security/sessions/revoke-others'),
    verifyAudit: (limit = 500) => api.get(`/admin/security/audit/verify${toQuery({ limit })}`),
    settings: {
      get: () => api.get('/admin/security/settings'),
      update: (data) => api.put('/admin/security/settings', data),
    },
  },

  analytics: {
    overview: (params, options) => api.get(`/admin/analytics/overview${toQuery(params)}`, options),
    visitors: (params, options) => api.get(`/admin/analytics/visitors${toQuery(params)}`, options),
    visitor: (id, options) => api.get(`/admin/analytics/visitors/${id}`, options),
    pages: (params, options) => api.get(`/admin/analytics/pages${toQuery(params)}`, options),
    sources: (params, options) => api.get(`/admin/analytics/sources${toQuery(params)}`, options),
    settings: {
      get: () => api.get('/admin/analytics/settings'),
      update: (data) => api.put('/admin/analytics/settings', data),
    },
    deleteData: (scope) => api.delete(`/admin/analytics/data?scope=${encodeURIComponent(scope)}`),
    exportCsv: (params) =>
      api.download(`/admin/analytics/export${toQuery(params)}`, `future-xy-visitors-${params.range ?? '7d'}.csv`),
  },
};
