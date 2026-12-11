<script module lang="ts">
  export type View = 'setup' | 'home' | 'outcome' | 'side' | 'debate' | 'verdict' | 'history' | 'settings';
</script>

<script lang="ts">
  import DebateScreen from './components/DebateScreen.svelte';
  import HistoryScreen from './components/HistoryScreen.svelte';
  import HomeScreen from './components/HomeScreen.svelte';
  import KeySetupScreen from './components/KeySetupScreen.svelte';
  import OutcomeScreen from './components/OutcomeScreen.svelte';
  import SettingsScreen from './components/SettingsScreen.svelte';
  import SideScreen from './components/SideScreen.svelte';
  import VerdictScreen from './components/VerdictScreen.svelte';
  import type { Debate, Question, Side } from './lib/debate/types';
  import { lastUnresolved, setOutcome } from './lib/history.svelte';
  import { finishDebate, session, startDebate } from './lib/session.svelte';
  import { settings } from './lib/settings.svelte';

  function startView(): View {
    if (!settings.apiKey) return 'setup';
    if (session.debate) return session.debate.phase === 'done' ? 'verdict' : 'debate';
    return 'home';
  }

  let view: View = $state(startView());
  let picked: Question | null = $state(null);
  let open: Debate | null = $state(null);

  $effect(() => {
    if (view === 'debate' && session.debate?.phase === 'done') view = 'verdict';
  });

  const go = (next: View) => () => (view = next);

  function pick(q: Question) {
    picked = q;
    open = lastUnresolved(q.text);
    view = open ? 'outcome' : 'side';
  }

  function choose(side: Side) {
    if (!picked) return;
    void startDebate(picked, side);
    view = 'debate';
  }
</script>

{#if view === 'setup'}
  <KeySetupScreen onDone={go('home')} />
{:else if view === 'settings'}
  <SettingsScreen onBack={go('home')} onKeyRemoved={go('setup')} />
{:else if view === 'home'}
  <HomeScreen onPick={pick} onContinue={go('debate')} onHistory={go('history')} onSettings={go('settings')} />
{:else if view === 'outcome' && open}
  <OutcomeScreen debate={open} onBack={go('home')} onAnswer={(o) => (setOutcome(open!.id, o), (view = 'side'))} />
{:else if view === 'side' && picked}
  <SideScreen question={picked} onPick={choose} onBack={go('home')} />
{:else if view === 'debate' && session.debate}
  <DebateScreen debate={session.debate} onBack={go('home')} onSettings={go('settings')} />
{:else if view === 'verdict' && session.debate?.phase === 'done'}
  <VerdictScreen debate={session.debate} onDone={() => (finishDebate(), (view = 'home'))} />
{:else if view === 'history'}
  <HistoryScreen onBack={go('home')} />
{:else}
  <HomeScreen onPick={pick} onContinue={go('debate')} onHistory={go('history')} onSettings={go('settings')} />
{/if}
