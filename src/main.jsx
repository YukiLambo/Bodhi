import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { startPress } from './lib/press';
import './index.css';

startPress();

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
