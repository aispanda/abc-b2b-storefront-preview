import React from 'react';
import { createRoot } from 'react-dom/client';
import './styles/tokens.generated.css';
import './styles/admin-theme.css';
import { BackOfficeExplorer } from './components/admin-explorer/BackOfficeExplorer.jsx';

createRoot(document.getElementById('root')).render(
  <React.StrictMode><BackOfficeExplorer /></React.StrictMode>,
);
