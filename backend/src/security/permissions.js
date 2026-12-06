/**
 * Central permission map. Every admin route declares the permission it needs;
 * the frontend only uses this list to hide controls it cannot use anyway.
 */

export const ROLES = ['owner', 'admin', 'editor', 'support', 'viewer'];

export const PERMISSIONS = {
  DASHBOARD_VIEW: 'dashboard.view',
  ANALYTICS_VIEW: 'analytics.view',
  ANALYTICS_MANAGE: 'analytics.manage',
  ANALYTICS_EXPORT: 'analytics.export',
  ANALYTICS_DELETE: 'analytics.delete',
  SERVICES_VIEW: 'services.view',
  SERVICES_MANAGE: 'services.manage',
  PRODUCTS_VIEW: 'products.view',
  PRODUCTS_MANAGE: 'products.manage',
  OFFERS_MANAGE: 'offers.manage',
  ORDERS_VIEW: 'orders.view',
  ORDERS_MANAGE: 'orders.manage',
  MESSAGES_VIEW: 'messages.view',
  MESSAGES_MANAGE: 'messages.manage',
  NEWSLETTER_VIEW: 'newsletter.view',
  NEWSLETTER_MANAGE: 'newsletter.manage',
  SETTINGS_VIEW: 'settings.view',
  SETTINGS_MANAGE: 'settings.manage',
  SECURITY_VIEW: 'security.view',
  SECURITY_MANAGE: 'security.manage',
  SECURITY_BLOCKS: 'security.blocks',
  SECURITY_SESSIONS: 'security.sessions',
  AUDIT_VIEW: 'audit.view',
  USERS_MANAGE: 'users.manage',
  DATA_EXPORT: 'data.export',
  DATA_DELETE: 'data.delete',
};

const ALL = Object.values(PERMISSIONS);

/**
 * Least privilege by default. `owner` is the super admin; `admin` runs the
 * platform but cannot manage accounts or change the security posture.
 */
export const ROLE_PERMISSIONS = {
  owner: ALL,
  admin: ALL.filter(
    (permission) =>
      ![
        PERMISSIONS.USERS_MANAGE,
        PERMISSIONS.SECURITY_MANAGE,
        PERMISSIONS.SECURITY_SESSIONS,
      ].includes(permission),
  ),
  editor: [
    PERMISSIONS.DASHBOARD_VIEW,
    PERMISSIONS.ANALYTICS_VIEW,
    PERMISSIONS.SERVICES_VIEW,
    PERMISSIONS.SERVICES_MANAGE,
    PERMISSIONS.PRODUCTS_VIEW,
    PERMISSIONS.PRODUCTS_MANAGE,
    PERMISSIONS.OFFERS_MANAGE,
    PERMISSIONS.SETTINGS_VIEW,
  ],
  support: [
    PERMISSIONS.DASHBOARD_VIEW,
    PERMISSIONS.ANALYTICS_VIEW,
    PERMISSIONS.ORDERS_VIEW,
    PERMISSIONS.ORDERS_MANAGE,
    PERMISSIONS.MESSAGES_VIEW,
    PERMISSIONS.MESSAGES_MANAGE,
  ],
  viewer: [
    PERMISSIONS.DASHBOARD_VIEW,
    PERMISSIONS.ANALYTICS_VIEW,
    PERMISSIONS.ORDERS_VIEW,
    PERMISSIONS.SERVICES_VIEW,
    PERMISSIONS.PRODUCTS_VIEW,
    PERMISSIONS.MESSAGES_VIEW,
  ],
};

/** Permissions for a role; unknown roles get nothing. */
export function permissionsForRole(role) {
  return ROLE_PERMISSIONS[role] ?? [];
}

/** `owner` always passes, so a permission typo can never lock the owner out. */
export function roleHasPermission(role, permission) {
  if (role === 'owner') return true;
  return permissionsForRole(role).includes(permission);
}

/** Navigation metadata returned to the dashboard so it only renders usable links. */
export function permissionsFor(admin) {
  return permissionsForRole(admin?.role ?? '');
}
