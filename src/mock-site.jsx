import React from 'react';
import { createRoot } from 'react-dom/client';
import { StorefrontJourneyApp } from './components/StorefrontJourney.jsx';
import './styles/tokens.generated.css';
import './styles/mock-site.css';

// Thin entry only: every screen/component lives in the Storybook
// component library (src/components/StorefrontJourney.jsx + shared
// primitives). This file must define no components — REG-DUP enforces.
createRoot(document.getElementById('root')).render(<StorefrontJourneyApp />);
