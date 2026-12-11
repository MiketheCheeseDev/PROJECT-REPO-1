<script module lang="ts">
  export type View = 'setup' | 'home' | 'outcome' | 'side' | 'debate' | 'verdict' | 'history' | 'settings';
</script>

<script lang="ts">
  import HomeScreen from './components/HomeScreen.svelte';
  import KeySetupScreen from './components/KeySetupScreen.svelte';
  import Screen from './components/Screen.svelte';
  import SettingsScreen from './components/SettingsScreen.svelte';
  import type { Question } from './lib/debate/types';
  import { session } from './lib/session.svelte';
  import { settings } from './lib/settings.svelte';

  function startView(): View {
    if (!settings.apiKey) return 'setup';
    if (session.debate) return session.debate.phase === 'done' ? 'verdict' : 'debate';
    return 'home';
  }

  let view: View = $state(startView());
  let picked: Question | null = $state(null);

  const go = (next: View) => () => (view = next);
</script>

{#if view === 'setup'}
  <KeySetupScreen onDone={go('home')} />
{:else if view === 'settings'}
  <SettingsScreen onBack={go('home')} onKeyRemoved={go('setup')} />
{:else if view === 'home'}
  <HomeScreen onPick={(q) => ((picked = q), (view = 'side'))} onHistory={go('history')} onSettings={go('settings')} />
{:else}
  <Screen title={picked?.text ?? 'Verdict'} onBack={go('home')}>
    <p class="muted">Coming soon.</p>
  </Screen>
{/if}
