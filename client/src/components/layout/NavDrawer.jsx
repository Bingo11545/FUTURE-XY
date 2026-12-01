import { useEffect, useId, useRef, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { ChevronDown, X } from 'lucide-react';
import { Button, NAV_LINKS } from '@futurexy/shared';
import logo from '../../assets/images/logo.png';

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';
const drawerLinkClass = ({ isActive }) => `nav-drawer__link${isActive ? ' is-active' : ''}`;

/**
 * Mobile side drawer. It is a sibling of <header>, not a child, because the
 * sticky header's backdrop-filter would otherwise become the containing block
 * for the fixed drawer.
 */
export function NavDrawer({ open, menus, onClose }) {
  const drawer = useRef(null);
  const closeButton = useRef(null);
  const [expanded, setExpanded] = useState({});
  const baseId = useId().replace(/[^a-zA-Z0-9_-]/g, '');

  // Focus the close button on open, collapse the accordions on close.
  useEffect(() => {
    if (!open) {
      setExpanded((previous) => (Object.keys(previous).length ? {} : previous));
      return undefined;
    }
    const frame = requestAnimationFrame(() => closeButton.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [open]);

  // Lock background scrolling while the drawer is open.
  useEffect(() => {
    if (!open) return undefined;

    const { body, documentElement } = document;
    const previousBody = body.style.overflow;
    const previousRoot = documentElement.style.overflow;
    body.style.overflow = 'hidden';
    documentElement.style.overflow = 'hidden';

    return () => {
      body.style.overflow = previousBody;
      documentElement.style.overflow = previousRoot;
    };
  }, [open]);

  // Escape closes; Tab stays inside the open drawer.
  useEffect(() => {
    if (!open) return undefined;

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== 'Tab') return;

      const nodes = Array.from(drawer.current?.querySelectorAll(FOCUSABLE) ?? []).filter(
        (node) => node.offsetParent !== null,
      );
      if (!nodes.length) return;

      const first = nodes[0];
      const last = nodes[nodes.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  return (
    <>
      <div
        className={`nav-scrim${open ? ' is-open' : ''}`}
        aria-hidden="true"
        onClick={onClose}
      />

      <div
        id="mobile-menu"
        ref={drawer}
        className={`nav-drawer${open ? ' is-open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label="Site navigation"
        aria-hidden={!open}
      >
        <div className="nav-drawer__header">
          <Link to="/" className="brand nav-drawer__brand" aria-label="FUTURE XY home" onClick={onClose}>
            <img className="brand__logo" src={logo} alt="FUTURE XY" />
          </Link>
          <button
            ref={closeButton}
            type="button"
            className="nav-drawer__close"
            aria-label="Close menu"
            onClick={onClose}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <nav className="nav-drawer__nav" aria-label="Mobile primary">
          <ul className="nav-drawer__list">
            {NAV_LINKS.map((link) => {
              const items = link.menu ? menus[link.menu] ?? [] : [];

              if (!items.length) {
                return (
                  <li key={link.to}>
                    <NavLink
                      to={link.to}
                      className={drawerLinkClass}
                      end={link.to === '/'}
                      onClick={onClose}
                    >
                      {link.label}
                    </NavLink>
                  </li>
                );
              }

              const isExpanded = Boolean(expanded[link.to]);
              const panelId = `${baseId}-${link.menu}`;

              return (
                <li key={link.to} className="nav-drawer__group">
                  <div className="nav-drawer__row">
                    <NavLink
                      to={link.to}
                      className={drawerLinkClass}
                      onClick={onClose}
                    >
                      {link.label}
                    </NavLink>
                    <button
                      type="button"
                      className="nav-drawer__caret"
                      aria-expanded={isExpanded}
                      aria-controls={panelId}
                      aria-label={`${isExpanded ? 'Collapse' : 'Expand'} ${link.label} menu`}
                      onClick={() =>
                        setExpanded((previous) => ({
                          ...previous,
                          [link.to]: !previous[link.to],
                        }))
                      }
                    >
                      <ChevronDown size={17} aria-hidden="true" />
                    </button>
                  </div>

                  <div
                    id={panelId}
                    className={`nav-drawer__sub${isExpanded ? ' is-open' : ''}`}
                  >
                    <div className="nav-drawer__sub-inner">
                      {items.map((item) => (
                        <Link key={item.to} to={item.to} onClick={onClose}>
                          {item.label}
                        </Link>
                      ))}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="nav-drawer__footer">
          <Button as={Link} to="/contact" size="sm" onClick={onClose}>
            Get a Quote
          </Button>
        </div>
      </div>
    </>
  );
}
