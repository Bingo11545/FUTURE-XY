import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ChevronDown, Menu } from 'lucide-react';
import { Button, NAV_LINKS } from '@futurexy/shared';
import { services } from '../../data/services.js';
import { productService } from '../../services/productService.js';
import { NavDrawer } from './NavDrawer.jsx';
const logoWebp = '/logo-small.webp';
const logoPng = '/logo-small.png';

const linkClass = ({ isActive }) => `nav__link${isActive ? ' is-active' : ''}`;

/** Desktop dropdown: opens on hover, on click and from the keyboard. */
function NavDropdown({ link, items, alignRight }) {
  const [open, setOpen] = useState(false);
  const wrapper = useRef(null);
  const toggle = useRef(null);
  const closeTimer = useRef(null);
  const pendingFocus = useRef(null);
  const menuId = useId();
  const { pathname } = useLocation();

  const show = useCallback(() => {
    window.clearTimeout(closeTimer.current);
    setOpen(true);
  }, []);

  // Small delay keeps the menu open while the pointer crosses the gap.
  const hide = useCallback(() => {
    closeTimer.current = window.setTimeout(() => setOpen(false), 140);
  }, []);

  useEffect(() => () => window.clearTimeout(closeTimer.current), []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return undefined;

    const onPointerDown = (event) => {
      if (!wrapper.current?.contains(event.target)) setOpen(false);
    };
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
        requestAnimationFrame(() => toggle.current?.focus());
      }
    };

    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const menuItems = () =>
    Array.from(wrapper.current?.querySelectorAll('[role="menuitem"]') ?? []).filter(
      (element) => element.offsetParent !== null,
    );

  // Wait for the open state to commit before moving focus into the menu,
  // otherwise the links are still visibility:hidden and cannot take focus.
  useEffect(() => {
    if (!open || !pendingFocus.current) return;
    const position = pendingFocus.current;
    pendingFocus.current = null;
    const all = menuItems();
    if (!all.length) return;
    all[position === 'last' ? all.length - 1 : 0].focus();
  }, [open]);

  const focusItem = (index) => {
    const all = menuItems();
    if (!all.length) return;
    all[(index + all.length) % all.length].focus();
  };

  const onToggleKeyDown = (event) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();

    const position = event.key === 'ArrowDown' ? 'first' : 'last';

    if (open) {
      focusItem(position === 'last' ? -1 : 0);
      return;
    }

    pendingFocus.current = position;
    show();
  };

  const onMenuKeyDown = (event) => {
    const all = menuItems();
    const index = all.indexOf(document.activeElement);

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      focusItem(index + 1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      focusItem(index < 0 ? -1 : index - 1);
    } else if (event.key === 'Home') {
      event.preventDefault();
      focusItem(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      focusItem(-1);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      setOpen(false);
      toggle.current?.focus();
    } else if (event.key === 'Tab') {
      setOpen(false);
    }
  };

  return (
    <div
      className={`nav__item${open ? ' is-open' : ''}`}
      ref={wrapper}
      onMouseEnter={show}
      onMouseLeave={hide}
    >
      <NavLink to={link.to} className={linkClass} end={link.to === '/'}>
        {link.label}
      </NavLink>
      <button
        ref={toggle}
        type="button"
        className="nav__caret"
        aria-expanded={open}
        aria-controls={menuId}
        aria-haspopup="true"
        aria-label={open ? `Close ${link.label} menu` : `Open ${link.label} menu`}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onToggleKeyDown}
      >
        <ChevronDown size={13} aria-hidden="true" />
      </button>

      <div
        id={menuId}
        role="menu"
        aria-label={`${link.label} menu`}
        className={`nav__dropdown${open ? ' is-open' : ''}${alignRight ? ' nav__dropdown--right' : ''}`}
        onMouseEnter={show}
        onMouseLeave={hide}
        onKeyDown={onMenuKeyDown}
      >
        {items.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            role="menuitem"
            tabIndex={-1}
            className="nav__dropdown-link"
            onClick={() => setOpen(false)}
          >
            {item.label}
          </Link>
        ))}
        <Link
          to={link.to}
          role="menuitem"
          tabIndex={-1}
          className="nav__dropdown-all"
          onClick={() => setOpen(false)}
        >
          View all {link.label.toLowerCase()}
        </Link>
      </div>
    </div>
  );
}

export function Navbar() {
  const [open, setOpen] = useState(false);
  const toggleRef = useRef(null);
  const { pathname } = useLocation();

  // Services are static; only products come from the API. Defer the fetch so it
  // does not compete with the first paint / LCP.
  const [products, setProducts] = useState(null);
  useEffect(() => {
    let active = true;
    const run = () => {
      productService
        .list({ limit: 6 })
        .then((payload) => {
          if (active) setProducts(payload?.data ?? []);
        })
        .catch(() => {
          if (active) setProducts([]);
        });
    };
    const id =
      typeof window !== 'undefined' && 'requestIdleCallback' in window
        ? window.requestIdleCallback(run, { timeout: 1500 })
        : window.setTimeout(run, 0);
    return () => {
      active = false;
      if (typeof window !== 'undefined' && 'cancelIdleCallback' in window && typeof id === 'number') {
        // requestIdleCallback returns a number too; cancelIdleCallback is safe for it.
        try {
          window.cancelIdleCallback(id);
        } catch {
          window.clearTimeout(id);
        }
      } else {
        window.clearTimeout(id);
      }
    };
  }, []);

  // Close without stealing focus when the route changes underneath the drawer.
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const closeMenu = useCallback(() => {
    setOpen(false);
    requestAnimationFrame(() => toggleRef.current?.focus());
  }, []);

  const menus = {
    services: [
      { to: '/services/digital-gifts', label: 'Personalized Digital Gifts' },
      ...services.map((service) => ({ to: `/services/${service.slug}`, label: service.title })),
    ],
    products: (products ?? []).map((item) => ({ to: `/products/${item.slug}`, label: item.name })),
  };

  return (
    <>
      <header className="nav">
        <div className="container nav__inner">
          <Link to="/" className="brand" aria-label="FUTURE XY home">
            <picture>
              <source srcSet={logoWebp} type="image/webp" />
              <img
                className="brand__logo"
                src={logoPng}
                alt="FUTURE XY"
                width="132"
                height="88"
                fetchPriority="high"
                decoding="async"
              />
            </picture>
          </Link>

          <nav className="nav__links" aria-label="Primary">
            {NAV_LINKS.map((link, index) => {
              const items = link.menu ? menus[link.menu] : [];

              if (!items.length) {
                return (
                  <div className="nav__item" key={link.to}>
                    <NavLink to={link.to} className={linkClass} end={link.to === '/'}>
                      {link.label}
                    </NavLink>
                  </div>
                );
              }

              return (
                <NavDropdown
                  key={link.to}
                  link={link}
                  items={items}
                  alignRight={index >= 2}
                />
              );
            })}
          </nav>

          <div className="nav__actions">
            <Button as={Link} to="/contact" size="sm">
              Get a Quote
            </Button>
            <button
              ref={toggleRef}
              type="button"
              className="nav__toggle"
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label="Open menu"
              onClick={() => (open ? closeMenu() : setOpen(true))}
            >
              <Menu size={18} aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <NavDrawer open={open} menus={menus} onClose={closeMenu} />
    </>
  );
}
