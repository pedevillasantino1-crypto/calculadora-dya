import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/italiana';
import '@fontsource-variable/jost';
import './styles/base.css';
import './styles/shop.css';
import { App } from './App';

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
