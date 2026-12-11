<script lang="ts">
  import { onMount } from 'svelte';
  import Screen from './Screen.svelte';
  import VoteRow from './VoteRow.svelte';
  import { JUDGES } from '../lib/debate/judges';
  import { label } from '../lib/debate/prompts';
  import type { Debate } from '../lib/debate/types';
  import { dur } from '../lib/motion';

  let { debate, onDone }: { debate: Debate; onDone: () => void } = $props();

  const votes = $derived(debate.votes ?? []);
  let shown = $state(0);
  const revealed = $derived(shown >= votes.length);

  onMount(() => {
    const step = dur(400);
    if (step === 0) {
      shown = votes.length;
      return;
    }
    const timer = setInterval(() => {
      shown += 1;
      if (shown >= votes.length) clearInterval(timer);
    }, step);
    shown = 1;
    return () => clearInterval(timer);
  });

  const judgeOf = (id: string) => JUDGES.find((j) => j.id === id)!;
</script>

<Screen title={debate.question.text}>
  <section class="panel">
    <h2 class="panel-title">The judges</h2>
    <ol class="plain-list votes" aria-label="Votes">
      {#each votes.slice(0, shown) as v (v.judgeId)}
        <VoteRow judge={judgeOf(v.judgeId)} label={label(debate.question, v.vote)} yes={v.vote === 'yes'} reason={v.reason} />
      {/each}
    </ol>
  </section>

  <div class="verdict" aria-live="polite">
    {#if revealed && debate.verdict}
      <p class="result">
        {label(debate.question, debate.verdict.decision)}
        {debate.verdict.yes} : {debate.verdict.no}
      </p>
      <p class="muted">{debate.verdict.userWon ? 'You won' : 'You lost'}</p>
    {/if}
  </div>

  {#if revealed}
    <button class="button primary wide" type="button" onclick={onDone}>Done</button>
  {/if}
</Screen>

<style>
  .votes {
    gap: 0;
  }

  .verdict {
    text-align: center;
  }

  .verdict p {
    margin: 0;
  }

  .result {
    font-size: var(--fs-xl);
    font-weight: 650;
    font-variant-numeric: tabular-nums;
  }
</style>
