/** Status values shared by the API, the admin filters and public queries. */

export const PUBLISH_STATUS = { DRAFT: 'draft', PUBLISHED: 'published' };
export const PUBLISH_STATUSES = Object.values(PUBLISH_STATUS);

export const CONTACT_STATUS = {
  NEW: 'new',
  READ: 'read',
  IN_PROGRESS: 'in_progress',
  REPLIED: 'replied',
  CLOSED: 'closed',
};
export const CONTACT_STATUSES = Object.values(CONTACT_STATUS);

export const QUOTE_STATUS = {
  PENDING: 'pending',
  REVIEWED: 'reviewed',
  IN_PROGRESS: 'in_progress',
  COMPLETED: 'completed',
  REJECTED: 'rejected',
};
export const QUOTE_STATUSES = Object.values(QUOTE_STATUS);

export const STATUS_LABELS = {
  draft: 'Draft',
  published: 'Published',
  new: 'New',
  read: 'Read',
  in_progress: 'In Progress',
  replied: 'Replied',
  closed: 'Closed',
  pending: 'Pending',
  reviewed: 'Reviewed',
  in_progress: 'In progress',
  completed: 'Completed',
  rejected: 'Rejected',
  confirmed: 'Confirmed',
  processing: 'Processing',
  cancelled: 'Cancelled',
};

/** Semantic badge tone for each status. */
export const STATUS_TONES = {
  draft: 'neutral',
  published: 'success',
  new: 'accent',
  read: 'neutral',
  in_progress: 'accent',
  replied: 'success',
  closed: 'neutral',
  pending: 'warning',
  reviewed: 'accent',
  in_progress: 'accent',
  completed: 'success',
  rejected: 'danger',
  confirmed: 'success',
  processing: 'accent',
  cancelled: 'danger',
};

export const FAQ_SCOPES = ['general', 'service', 'quote'];

export const ORDER_STATUS = {
  PENDING: 'pending',
  CONFIRMED: 'confirmed',
  PROCESSING: 'processing',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
};
export const ORDER_STATUSES = Object.values(ORDER_STATUS);
