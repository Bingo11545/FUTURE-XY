import { api } from './api.js';

/** Gift orders use the existing order API and the existing Order collection. */
export const giftOrderService = {
  create: (payload) => api.post('/orders/gift', payload),
};
