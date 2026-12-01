import React from 'react';
import { createRoot } from 'react-dom/client';

import '@futurexy/shared/styles/tokens.css';
import '@futurexy/shared/styles/components.css';
import './styles/admin.css';
import './styles/analytics.css';
import './styles/security.css';
import './styles/responsive.css';

import { App } from './app/App.jsx';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
