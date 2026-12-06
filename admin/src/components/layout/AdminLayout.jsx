import { useCallback, useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  BadgePercent,
  Ban,
  BarChart3,
  ExternalLink,
  KeyRound,
  LayoutDashboard,
  Layers,
  LogOut,
  Mail,
  Menu,
  MonitorSmartphone,
  Package,
  Settings,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { Button } from '@futurexy/shared';
import { useAuth } from '../../app/providers/AuthProvider.jsx';
import { adminEnv } from '../../config/env.js';
import logo from '../../assets/images/logo.png';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/analytics', label: 'Visitors & Analytics', icon: BarChart3, end: true },
  { to: '/services', label: 'Digital Services', icon: Layers },
  { to: '/products', label: 'Digital Products', icon: Package },
  { to: '/orders', label: 'Orders', icon: ShoppingBag },
  { to: '/offers', label: 'Promotional Offers', icon: BadgePercent },
  { to: '/messages', label: 'Messages', icon: Mail },
  { to: '/newsletter', label: 'Newsletter', icon: Mail },
  { to: '/settings', label: 'Social Settings', icon: Settings },
  { to: '/analytics/settings', label: 'Analytics Settings', icon: SlidersHorizontal },
];

/** Security group; each entry declares the permission that makes it useful. */
const SECURITY_NAV = [
  { to: '/security', label: 'Security Center', icon: ShieldCheck, permission: 'security.view' },
  { to: '/security/ip', label: 'IP Management', icon: Ban, permission: 'security.view' },
  { to: '/security/sessions', label: 'Admin Sessions', icon: MonitorSmartphone },
  { to: '/security/settings', label: 'Security Settings', icon: KeyRound, permission: 'security.view' },
];

const PAGE_TITLES = {
  '/': 'Dashboard',
  '/analytics': 'Visitors & Analytics',
  '/analytics/settings': 'Analytics Settings',
  '/services': 'Digital Services',
  '/products': 'Digital Products',
  '/orders': 'Orders',
  '/offers': 'Promotional Offers',
  '/messages': 'Messages',
  '/newsletter': 'Newsletter',
  '/settings': 'Social Media Settings',
  '/security': 'Security Center',
  '/security/ip': 'IP Management',
  '/security/sessions': 'Admin Sessions',
  '/security/settings': 'Security Settings',
};

export function AdminLayout() {
  const { admin, logout } = useAuth();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const toggleRef = useRef(null);
  const closeRef = useRef(null);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const closeSidebar = useCallback((restoreFocus = true) => {
    setOpen(false);
    if (restoreFocus) requestAnimationFrame(() => toggleRef.current?.focus());
  }, []);

  // Mobile drawer behaviour: Escape closes, background scrolling is locked and
  // focus moves to the close button (and back to the toggle afterwards).
  useEffect(() => {
    if (!open) return undefined;

    const { body, documentElement } = document;
    const previousBody = body.style.overflow;
    const previousRoot = documentElement.style.overflow;
    body.style.overflow = 'hidden';
    documentElement.style.overflow = 'hidden';

    const focusFrame = requestAnimationFrame(() => closeRef.current?.focus());

    const onKeyDown = (event) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      closeSidebar();
    };

    document.addEventListener('keydown', onKeyDown);

    return () => {
      cancelAnimationFrame(focusFrame);
      document.removeEventListener('keydown', onKeyDown);
      body.style.overflow = previousBody;
      documentElement.style.overflow = previousRoot;
    };
  }, [open, closeSidebar]);

  const initial = (admin?.name ?? 'A').trim().charAt(0);

  // The API enforces permissions; hiding entries just avoids dead ends.
  const permissions = admin?.permissions ?? [];
  const securityItems = SECURITY_NAV.filter(
    (item) => !item.permission || permissions.includes(item.permission),
  );

  return (
    <div className="admin">
      <div
        className={`sidebar-scrim${open ? ' is-open' : ''}`}
        aria-hidden="true"
        onClick={() => closeSidebar()}
      />

      <aside id="admin-sidebar" className={`sidebar${open ? ' is-open' : ''}`}>
        <div className="sidebar__brand">
          <div className="sidebar__brand-main">
            <img className="sidebar__logo" src={logo} alt="FUTURE XY" />
            <span className="sidebar__tag">Admin</span>
          </div>
          <button
            ref={closeRef}
            type="button"
            className="sidebar__close"
            aria-label="Close navigation"
            onClick={() => closeSidebar()}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <p className="sidebar__group">Management</p>
        {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) => `sidebar__link${isActive ? ' is-active' : ''}`}
            onClick={() => closeSidebar()}
          >
            <Icon size={16} strokeWidth={1.75} aria-hidden="true" />
            {label}
          </NavLink>
        ))}

        <p className="sidebar__group">Security</p>
        {securityItems.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) => `sidebar__link${isActive ? ' is-active' : ''}`}
            onClick={() => closeSidebar()}
          >
            <Icon size={16} strokeWidth={1.75} aria-hidden="true" />
            {label}
          </NavLink>
        ))}

        <div className="sidebar__foot">
          {adminEnv.siteUrl ? (
            <a
              className="sidebar__link"
              href={adminEnv.siteUrl}
              target="_blank"
              rel="noreferrer"
            >
              <ExternalLink size={16} strokeWidth={1.75} aria-hidden="true" />
              View website
            </a>
          ) : null}
          <button type="button" className="sidebar__link" onClick={logout} style={{ width: '100%', background: 'none', cursor: 'pointer' }}>
            <LogOut size={16} strokeWidth={1.75} aria-hidden="true" />
            Sign out
          </button>
        </div>
      </aside>

      <div className="admin__main">
        <header className="topbar">
          <div className="row" style={{ minWidth: 0 }}>
            <button
              ref={toggleRef}
              type="button"
              className="sidebar-toggle"
              aria-label={open ? 'Close navigation' : 'Open navigation'}
              aria-expanded={open}
              aria-controls="admin-sidebar"
              onClick={() => (open ? closeSidebar() : setOpen(true))}
            >
              {open ? <X size={18} /> : <Menu size={18} />}
            </button>
            <nav className="topbar__crumbs" aria-label="Breadcrumb">
              <span>Admin</span>
              <span aria-hidden="true">/</span>
              <strong>{PAGE_TITLES[pathname] ?? 'Page'}</strong>
            </nav>
          </div>

          <div className="topbar__actions">
            <div className="topbar__user">
              <span className="avatar" aria-hidden="true">
                {initial}
              </span>
              <span className="topbar__user-name">{admin?.name ?? 'Administrator'}</span>
            </div>
            <Button variant="ghost" size="sm" onClick={logout}>
              Sign out
            </Button>
          </div>
        </header>

        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
