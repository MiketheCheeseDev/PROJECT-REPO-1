<script lang="ts">
  import type { Snippet } from 'svelte';

  let { title, onBack, children }: { title: string; onBack?: () => void; children: Snippet } = $props();
</script>

<main class="screen">
  <header class="screen-header">
    {#if onBack}
      <button class="icon-button" type="button" aria-label="Back" onclick={onBack}>
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
          <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </button>
    {/if}
    <h1 class="screen-title">{title}</h1>
  </header>
  {@render children()}
</main>

<style>
  .screen {
    display: flex;
    flex-direction: column;
    gap: var(--s4);
    max-width: var(--content-max);
    min-height: 100dvh;
    margin: 0 auto;
    padding: max(var(--s4), env(safe-area-inset-top)) var(--s4) max(var(--s4), env(safe-area-inset-bottom));
  }

  .screen-header {
    display: flex;
    align-items: center;
    gap: var(--s3);
  }

  .screen-title {
    margin: 0;
    font-size: var(--fs-lg);
    font-weight: 650;
  }
</style>
