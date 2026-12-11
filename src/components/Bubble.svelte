<script lang="ts">
  import { fade } from 'svelte/transition';
  import { dur } from '../lib/motion';

  let { speaker, text }: { speaker: 'user' | 'agent'; text: string } = $props();
</script>

<li class="bubble {speaker}" in:fade={{ duration: dur(200) }}>
  <span class="visually-hidden">{speaker === 'user' ? 'You:' : 'Agent:'}</span>
  {text}
</li>

<style>
  .bubble {
    max-width: 85%;
    padding: var(--s3) var(--s4);
    border-radius: var(--radius-lg);
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }

  .agent {
    align-self: flex-start;
    background: var(--surface-2);
    border-bottom-left-radius: var(--radius-sm);
  }

  .user {
    align-self: flex-end;
    background: var(--accent);
    color: var(--accent-text);
    border-bottom-right-radius: var(--radius-sm);
  }
</style>
