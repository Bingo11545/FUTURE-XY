import { api } from './api.js';

const toQuery = (params = {}) => {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') search.set(key, String(value));
  });
  const query = search.toString();
  return query ? `?${query}` : '';
};

export const productService = {
  list: (params) => api.get(`/products${toQuery(params)}`),
  featured: () => api.get('/products/featured').then((payload) => payload.data),
  bySlug: (slug) => api.get(`/products/${slug}`).then((payload) => payload.data),
};

export const offerService = {
  live: () => api.get('/offers').then((payload) => payload.data),
};

export const orderService = {
  create: (payload) => api.post('/orders', payload),
};
