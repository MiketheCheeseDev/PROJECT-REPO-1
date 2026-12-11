<script lang="ts">
  import Screen from './Screen.svelte';
  import type { Question } from '../lib/debate/types';
  import { session } from '../lib/session.svelte';
  import { questionFor, settings } from '../lib/settings.svelte';

  let {
    onPick,
    onContinue,
    onHistory,
    onSettings,
  }: {
    onPick: (q: Question) => void;
    onContinue: () => void;
    onHistory: () => void;
    onSettings: () => void;
  } = $props();

  let typed = $state('');

  function start(event: SubmitEvent) {
    event.preventDefault();
    if (typed.trim()) onPick(questionFor(typed));
  }
</script>

<Screen title="Verdict">
  {#if session.debate}
    <section class="panel stack">
      <h2 class="panel-title">Unfinished debate</h2>
      <p>{session.debate.question.text}</p>
      <button class="button primary wide" type="button" onclick={onContinue}>Continue</button>
    </section>
  {/if}

  <section class="panel stack">
    <h2 class="panel-title">Favourites</h2>
    <ul class="plain-list">
      {#each settings.favourites as q (q.text)}
        <li><button class="button wide" type="button" onclick={() => onPick(q)}>{q.text}</button></li>
      {/each}
    </ul>
  </section>

  <form class="panel stack" onsubmit={start}>
    <label class="field">
      <span>Another question</span>
      <input type="text" bind:value={typed} />
    </label>
    <button class="button" type="submit" disabled={!typed.trim()}>Start</button>
  </form>

  <nav class="row" aria-label="More">
    <button class="button" type="button" onclick={onHistory}>History</button>
    <button class="button" type="button" onclick={onSettings}>Settings</button>
  </nav>
</Screen>
