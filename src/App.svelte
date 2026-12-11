<script module lang="ts">
  export type View = 'setup' | 'home' | 'outcome' | 'side' | 'debate' | 'verdict' | 'history' | 'settings';
</script>

<script lang="ts">
  import Screen from './components/Screen.svelte';
  import { session } from './lib/session.svelte';
  import { settings } from './lib/settings.svelte';

  function startView(): View {
    if (!settings.apiKey) return 'setup';
    if (session.debate) return session.debate.phase === 'done' ? 'verdict' : 'debate';
    return 'home';
  }

  let view: View = $state(startView());
</script>

{#if view === 'home'}
  <Screen title="Verdict">
    <p class="muted">Coming soon.</p>
  </Screen>
{:else}
  <Screen title="Verdict" onBack={() => (view = 'home')}>
    <p class="muted">Coming soon.</p>
  </Screen>
{/if}
