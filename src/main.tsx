import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { initializeDynamicFirebase } from './lib/firebase.ts';

async function startApp() {
  try {
    await initializeDynamicFirebase();
  } catch (error) {
    console.error("Firebase setup failed:", error);
  }

  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

startApp();
