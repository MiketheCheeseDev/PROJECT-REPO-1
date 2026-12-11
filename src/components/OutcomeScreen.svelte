<script lang="ts">
  import Screen from './Screen.svelte';
  import type { Debate, Outcome } from '../lib/debate/types';
  import { label } from '../lib/debate/prompts';

  let { debate, onAnswer, onBack }: { debate: Debate; onAnswer: (o: Outcome) => void; onBack: () => void } = $props();

  const when = $derived(new Date(debate.startedAt).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }));
</script>

<Screen title={debate.question.text} {onBack}>
  <section class="panel stack">
    <p class="muted">
      On {when} the judges said {label(debate.question, debate.verdict!.decision)}
      {debate.verdict!.yes} : {debate.verdict!.no}.
    </p>
    <p class="ask">{debate.question.outcomeQuestion}</p>
    <div class="row">
      <button class="button" type="button" onclick={() => onAnswer('yes')}>Yes</button>
      <button class="button" type="button" onclick={() => onAnswer('no')}>No</button>
      <button class="button" type="button" onclick={() => onAnswer('skipped')}>Skip</button>
    </div>
  </section>
</Screen>

<style>
  .ask {
    margin: 0;
    font-size: var(--fs-lg);
    font-weight: 650;
  }
</style>
