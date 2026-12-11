<script lang="ts">
  import Bubble from './Bubble.svelte';
  import Composer from './Composer.svelte';
  import ErrorNotice from './ErrorNotice.svelte';
  import Screen from './Screen.svelte';
  import Thinking from './Thinking.svelte';
  import { roundOf } from '../lib/debate/machine';
  import { label } from '../lib/debate/prompts';
  import type { Debate, Stance } from '../lib/debate/types';
  import { dur } from '../lib/motion';
  import { retry, saveDraft, session, submitUser } from '../lib/session.svelte';

  let { debate, onBack, onSettings }: { debate: Debate; onBack: () => void; onSettings: () => void } = $props();

  const STANCE: Record<Stance, string> = { against: 'Against you', mixed: 'Mixed', with: 'With you' };

  const yourTurn = $derived(['answers', 'r1-user', 'r2-user', 'r3-user'].includes(debate.phase));
  const round = $derived(roundOf(debate.phase));
  const composerLabel = $derived(
    debate.phase === 'answers' ? 'Your answers' : debate.phase === 'r3-user' ? 'Your answer' : 'Your argument',
  );

  let end: HTMLElement | undefined = $state();

  $effect(() => {
    // Keep the newest message in view.
    void debate.turns.length;
    void debate.stance;
    void session.status.kind;
    end?.scrollIntoView({ block: 'end', behavior: dur(1) ? 'smooth' : 'auto' });
  });

  function send(text: string) {
    void submitUser(text);
  }
</script>

<Screen title={debate.question.text} {onBack}>
  <p class="meta muted">
    you: {label(debate.question, debate.side)}{#if debate.stance}&nbsp;· Agent: {STANCE[debate.stance.stance]}{/if}
  </p>

  <ol class="transcript">
    {#each debate.agentQuestions as q, i (i)}
      <Bubble speaker="agent" text={q} />
    {/each}
    {#if debate.facts}
      <Bubble speaker="user" text={debate.facts} />
    {/if}
    {#if debate.stance}
      <Bubble speaker="agent" text={`${STANCE[debate.stance.stance]}: ${debate.stance.reason}`} />
    {/if}
    {#each debate.turns as t, i (i)}
      <Bubble speaker={t.speaker} text={t.text} />
    {/each}
    {#if session.status.kind === 'thinking'}
      <li class="waiting"><Thinking /></li>
    {/if}
  </ol>

  <div class="bottom" bind:this={end}>
    <ErrorNotice status={session.status} onRetry={() => void retry()} {onSettings} />
    {#if debate.phase !== 'judging' && debate.phase !== 'done'}
      <p class="round">{round ? `Round ${round} of 3` : 'Before the debate'}</p>
      <Composer
        label={composerLabel}
        onSend={send}
        disabled={!yourTurn || session.status.kind !== 'idle'}
        draft={debate.draft}
        onDraft={saveDraft}
      />
    {/if}
  </div>
</Screen>

<style>
  .meta {
    margin: calc(-1 * var(--s3)) 0 0;
    font-size: var(--fs-sm);
  }

  .transcript {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: var(--s2);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .waiting {
    align-self: flex-start;
    padding: var(--s2) 0;
  }

  .bottom {
    position: sticky;
    bottom: 0;
    display: grid;
    gap: var(--s2);
    padding: var(--s3) 0 var(--s1);
    background: var(--bg);
  }

  .round {
    margin: 0;
    font-size: var(--fs-sm);
    font-weight: 650;
  }
</style>
