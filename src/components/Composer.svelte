<script lang="ts">
  import { untrack } from 'svelte';
  import { MAX_CHARS } from '../lib/debate/limit';

  let {
    label,
    onSend,
    disabled,
    draft = '',
    onDraft,
  }: { label: string; onSend: (text: string) => void; disabled: boolean; draft?: string; onDraft?: (text: string) => void } =
    $props();
  let text = $state(untrack(() => draft));

  function send(event: SubmitEvent) {
    event.preventDefault();
    if (disabled || !text.trim()) return;
    onSend(text.trim());
    text = '';
  }
</script>

<form class="composer" onsubmit={send}>
  <label class="field">
    <span>{label}</span>
    <textarea rows="3" maxlength={MAX_CHARS} bind:value={text} oninput={() => onDraft?.(text)}></textarea>
  </label>
  <div class="bar">
    <span class="count muted" aria-live="polite">{text.length}/{MAX_CHARS}</span>
    <button class="button primary" type="submit" disabled={disabled || !text.trim()}>Send</button>
  </div>
</form>

<style>
  .composer {
    display: grid;
    gap: var(--s2);
  }

  .bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--s3);
  }

  .count {
    font-size: var(--fs-xs);
    font-variant-numeric: tabular-nums;
  }
</style>
