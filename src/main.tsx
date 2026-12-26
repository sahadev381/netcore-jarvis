import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { FieldMobileApp } from './components/FieldMobileApp.tsx';
import './index.css';

const fieldToken = new URLSearchParams(window.location.search).get('field_token')?.trim();

createRoot(document.getElementById('root')!).render(
  fieldToken ? <FieldMobileApp token={fieldToken} /> : <App />
);

