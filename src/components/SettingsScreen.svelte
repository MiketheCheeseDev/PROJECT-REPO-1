<script lang="ts">
  import Screen from './Screen.svelte';
  import { clearHistory } from '../lib/history.svelte';
  import { DEFAULT_MODEL, questionFor, settings, updateSettings } from '../lib/settings.svelte';
  import { normalizeQuestion } from '../lib/debate/normalize';

  let { onBack, onKeyRemoved }: { onBack: () => void; onKeyRemoved: () => void } = $props();

  let newKey = $state('');
  let model = $state(settings.model);
  let favourite = $state('');
  let confirmClear = $state(false);
  let cleared = $state(false);

  function replaceKey(event: SubmitEvent) {
    event.preventDefault();
    if (!newKey.trim()) return;
    updateSettings((s) => (s.apiKey = newKey.trim()));
    newKey = '';
  }

  function removeKey() {
    updateSettings((s) => (s.apiKey = ''));
    onKeyRemoved();
  }

  function saveModel() {
    updateSettings((s) => (s.model = model.trim() || DEFAULT_MODEL));
    model = settings.model;
  }

  function addFavourite(event: SubmitEvent) {
    event.preventDefault();
    const text = favourite.trim();
    if (!text) return;
    const exists = settings.favourites.some((q) => normalizeQuestion(q.text) === normalizeQuestion(text));
    if (!exists) updateSettings((s) => s.favourites.push(questionFor(text)));
    favourite = '';
  }

  function removeFavourite(text: string) {
    updateSettings((s) => (s.favourites = s.favourites.filter((q) => q.text !== text)));
  }

  function clear() {
    clearHistory();
    confirmClear = false;
    cleared = true;
  }
</script>

<Screen title="Settings" {onBack}>
  <section class="panel">
    <h2 class="panel-title">Gemini API key</h2>
    <form class="stack" onsubmit={replaceKey}>
      <p class="muted">A key is saved on this device.</p>
      <label class="field">
        <span>New API key</span>
        <input type="password" autocomplete="off" spellcheck="false" bind:value={newKey} />
      </label>
      <div class="row">
        <button class="button" type="submit" disabled={!newKey.trim()}>Replace key</button>
        <button class="button danger" type="button" onclick={removeKey}>Remove key</button>
      </div>
    </form>
  </section>

  <section class="panel">
    <h2 class="panel-title">Model</h2>
    <label class="field">
      <span>Model</span>
      <input type="text" autocomplete="off" spellcheck="false" bind:value={model} onchange={saveModel} />
    </label>
  </section>

  <section class="panel stack">
    <h2 class="panel-title">Favourites</h2>
    <ul class="plain-list">
      {#each settings.favourites as q (q.text)}
        <li class="favourite">
          <span>{q.text}</span>
          <button class="button danger" type="button" aria-label={`Remove ${q.text}`} onclick={() => removeFavourite(q.text)}>
            Remove
          </button>
        </li>
      {/each}
    </ul>
    <form class="row add" onsubmit={addFavourite}>
      <label class="field grow">
        <span>New favourite</span>
        <input type="text" bind:value={favourite} />
      </label>
      <button class="button" type="submit" disabled={!favourite.trim()}>Add</button>
    </form>
  </section>

  <section class="panel stack">
    <h2 class="panel-title">History</h2>
    {#if confirmClear}
      <p>Clear all history?</p>
      <div class="row">
        <button class="button danger" type="button" onclick={clear}>Clear</button>
        <button class="button" type="button" onclick={() => (confirmClear = false)}>Cancel</button>
      </div>
    {:else}
      {#if cleared}<p class="muted" role="status">History cleared.</p>{/if}
      <div class="row">
        <button class="button danger" type="button" onclick={() => (confirmClear = true)}>Clear history</button>
      </div>
    {/if}
  </section>
</Screen>

<style>
  .favourite {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--s3);
  }

  .add {
    align-items: end;
  }

  .grow {
    flex: 1;
  }
</style>
