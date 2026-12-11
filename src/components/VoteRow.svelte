<script lang="ts">
  import { fade } from 'svelte/transition';
  import type { Judge } from '../lib/debate/judges';
  import { dur } from '../lib/motion';

  let { judge, label, yes, reason }: { judge: Judge; label: string; yes: boolean; reason: string } = $props();
</script>

<li class="vote" in:fade={{ duration: dur(200) }}>
  <div class="who">
    <span class="name">{judge.name}</span>
    <span class="job muted">{judge.job}</span>
  </div>
  <span class="badge" class:yes>{label}</span>
  <p class="reason">{reason}</p>
</li>

<style>
  .vote {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: var(--s1) var(--s3);
    padding: var(--s3) 0;
    border-top: 1px solid var(--line);
  }

  .vote:first-child {
    border-top: none;
  }

  .who {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: var(--s2);
  }

  .name {
    font-weight: 650;
  }

  .job {
    font-size: var(--fs-sm);
  }

  .badge {
    align-self: start;
    padding: var(--s1) var(--s2);
    border-radius: var(--radius-sm);
    background: var(--surface-2);
    font-size: var(--fs-xs);
    font-weight: 650;
    letter-spacing: 0.06em;
  }

  .badge.yes {
    background: var(--accent);
    color: var(--accent-text);
  }

  .reason {
    grid-column: 1 / -1;
    margin: 0;
    font-size: var(--fs-sm);
    color: var(--muted);
  }
</style>
