<script lang="ts">
  import type { GeminiErrorKind } from '../lib/gemini';
  import type { Status } from '../lib/session.svelte';

  let { status, onRetry, onSettings }: { status: Status; onRetry: () => void; onSettings: () => void } = $props();

  const MESSAGES: Record<GeminiErrorKind, string> = {
    rate_limit: 'Gemini is busy right now. Try again in a moment.',
    quota: 'The free daily limit for this model is used up. Pick another model in Settings, or try again tomorrow.',
    bad_key: 'Gemini refused your API key.',
    network: 'Could not reach Gemini. Check your connection.',
    bad_response: 'Gemini answered in an unexpected way.',
  };
</script>

{#if status.kind === 'cooldown'}
  <p class="notice" role="status">Waiting for Gemini… {status.secondsLeft} s</p>
{:else if status.kind === 'error'}
  <div class="notice panel" role="alert">
    <p>{MESSAGES[status.error]}</p>
    <div class="actions">
      <button class="button" type="button" onclick={onRetry}>Retry</button>
      {#if status.error === 'bad_key' || status.error === 'quota'}
        <button class="button" type="button" onclick={onSettings}>Open settings</button>
      {/if}
    </div>
  </div>
{/if}

<style>
  .notice {
    margin: 0;
    color: var(--warn);
    font-size: var(--fs-sm);
  }

  .notice p {
    margin: 0 0 var(--s3);
  }

  .actions {
    display: flex;
    gap: var(--s2);
  }
</style>
