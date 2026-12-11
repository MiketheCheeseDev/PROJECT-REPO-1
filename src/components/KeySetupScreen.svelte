<script lang="ts">
  import Screen from './Screen.svelte';
  import { updateSettings } from '../lib/settings.svelte';

  let { onDone }: { onDone: () => void } = $props();
  let key = $state('');

  function save(event: SubmitEvent) {
    event.preventDefault();
    if (!key.trim()) return;
    updateSettings((s) => (s.apiKey = key.trim()));
    onDone();
  }
</script>

<Screen title="Your Gemini API key">
  <section class="panel stack">
    <p>Verdict runs on your own Gemini API key. It stays on this device and is only sent to Google.</p>
    <p>
      <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer">Get a key in Google AI Studio</a>
    </p>
    <p class="muted">On Google's free tier, what you send may be used to improve Google's products.</p>
  </section>
  <form class="stack" onsubmit={save}>
    <label class="field">
      <span>Gemini API key</span>
      <input type="password" autocomplete="off" spellcheck="false" bind:value={key} />
    </label>
    <button class="button primary wide" type="submit" disabled={!key.trim()}>Save key</button>
  </form>
</Screen>
