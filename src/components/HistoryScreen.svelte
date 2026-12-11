<script lang="ts">
  import Screen from './Screen.svelte';
  import { normalizeQuestion } from '../lib/debate/normalize';
  import { label } from '../lib/debate/prompts';
  import type { Debate, Outcome } from '../lib/debate/types';
  import { forQuestion, history } from '../lib/history.svelte';

  let { onBack }: { onBack: () => void } = $props();

  /** One group per question, the most recently debated first. */
  const groups = $derived.by(() => {
    const seen = new Set<string>();
    const newestFirst = [...history.entries].sort((a, b) => b.startedAt.localeCompare(a.startedAt));
    const result: { text: string; debates: Debate[] }[] = [];
    for (const d of newestFirst) {
      const key = normalizeQuestion(d.question.text);
      if (seen.has(key)) continue;
      seen.add(key);
      result.push({ text: d.question.text, debates: forQuestion(d.question.text) });
    }
    return result;
  });

  const OUTCOME: Record<Outcome, string> = { yes: 'Yes', no: 'No', skipped: 'Skipped' };
  const day = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
</script>

<Screen title="History" {onBack}>
  {#each groups as g, i (g.text)}
    <section class="panel" aria-labelledby={`history-${i}`}>
      <h2 class="panel-title" id={`history-${i}`}>{g.text}</h2>
      <ul class="plain-list">
        {#each g.debates as d (d.id)}
          <li class="entry">
            <span class="when">{day(d.startedAt)}</span>
            <span class="muted">you: {label(d.question, d.side)}</span>
            <span class="result">{label(d.question, d.verdict!.decision)} {d.verdict!.yes} : {d.verdict!.no}</span>
            <span class="muted after">
              {d.outcome ? `${d.question.outcomeQuestion} ${OUTCOME[d.outcome]}` : 'Not asked yet'}
            </span>
          </li>
        {/each}
      </ul>
    </section>
  {:else}
    <p class="muted">No debates yet.</p>
  {/each}
</Screen>

<style>
  .entry {
    display: grid;
    grid-template-columns: auto 1fr auto;
    gap: var(--s1) var(--s3);
    align-items: baseline;
    padding: var(--s2) 0;
    border-top: 1px solid var(--line);
  }

  .entry:first-child {
    border-top: none;
  }

  .when,
  .result {
    font-weight: 650;
    font-variant-numeric: tabular-nums;
  }

  .after {
    grid-column: 1 / -1;
    font-size: var(--fs-sm);
  }
</style>
