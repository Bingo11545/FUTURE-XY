import React from 'react';
import { createRoot } from 'react-dom/client';

import '@futurexy/shared/styles/tokens.css';
import '@futurexy/shared/styles/components.css';
import './styles/globals.css';
import './styles/products.css';
import './styles/social.css';
import './styles/responsive.css';
import './styles/motion.css';
import './styles/projects.css';
import './styles/hero.css';
import './styles/nav-drawer.css';
import './styles/matrix.css';
import './styles/consent.css';
import './styles/legal.css';
import './styles/gifts.css';
import './styles/genna.css';

import { App } from './app/App.jsx';

// Service pages ship prerendered HTML inside #root. createRoot replaces that
// markup on boot, so there is no hydration pass and no mismatch to fix. Do not
// switch this to hydrateRoot: the prerendered page has no navbar, footer or
// providers, so the tree would not match.
createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
