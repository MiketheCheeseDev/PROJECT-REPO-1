<script lang="ts">
  import Screen from './Screen.svelte';
  import type { Question } from '../lib/debate/types';
  import { settings } from '../lib/settings.svelte';

  let {
    onPick,
    onHistory,
    onSettings,
  }: { onPick: (q: Question) => void; onHistory: () => void; onSettings: () => void } = $props();
</script>

<Screen title="Verdict">
  <section class="panel stack">
    <h2 class="panel-title">Favourites</h2>
    <ul class="plain-list">
      {#each settings.favourites as q (q.text)}
        <li><button class="button wide" type="button" onclick={() => onPick(q)}>{q.text}</button></li>
      {/each}
    </ul>
  </section>
  <nav class="row" aria-label="More">
    <button class="button" type="button" onclick={onHistory}>History</button>
    <button class="button" type="button" onclick={onSettings}>Settings</button>
  </nav>
</Screen>
