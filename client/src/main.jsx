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

import { App } from './app/App.jsx';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
