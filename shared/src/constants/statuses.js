/** Status values shared by the API, the admin filters and public queries. */

export const PUBLISH_STATUS = { DRAFT: 'draft', PUBLISHED: 'published' };
export const PUBLISH_STATUSES = Object.values(PUBLISH_STATUS);

export const CONTACT_STATUS = {
  UNREAD: 'unread',
  READ: 'read',
  REPLIED: 'replied',
  ARCHIVED: 'archived',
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
  unread: 'Unread',
  read: 'Read',
  replied: 'Replied',
  archived: 'Archived',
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
  unread: 'accent',
  read: 'neutral',
  replied: 'success',
  archived: 'neutral',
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
