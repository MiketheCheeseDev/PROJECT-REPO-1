<script lang="ts">
  import Screen from './Screen.svelte';
  import type { Question, Side } from '../lib/debate/types';

  let { question, onPick, onBack }: { question: Question; onPick: (s: Side) => void; onBack: () => void } = $props();
</script>

<Screen title={question.text} {onBack}>
  <section class="panel stack">
    <p class="ask">Which way do you lean?</p>
    <p class="muted">You argue for this side. The agent gives its honest view, then 11 judges vote.</p>
    <div class="choice">
      <button class="button primary wide" type="button" onclick={() => onPick('yes')}>{question.yesLabel}</button>
      <button class="button primary wide" type="button" onclick={() => onPick('no')}>{question.noLabel}</button>
    </div>
  </section>
</Screen>

<style>
  .ask {
    margin: 0;
    font-size: var(--fs-lg);
    font-weight: 650;
  }

  .choice {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--s3);
  }
</style>
