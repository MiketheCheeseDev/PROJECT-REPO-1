import '@fontsource-variable/inter';
import './app.css';
import { mount } from 'svelte';
import App from './App.svelte';
import { initHistory } from './lib/history.svelte';
import { initSession } from './lib/session.svelte';
import { initSettings } from './lib/settings.svelte';

initSettings();
initHistory();
void initSession();

const app = mount(App, { target: document.getElementById('app')! });

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch((err) => console.warn('No offline support', err));
}

export default app;
