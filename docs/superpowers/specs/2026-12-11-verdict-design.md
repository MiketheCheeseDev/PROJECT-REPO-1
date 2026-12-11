# Verdict: argue a daily decision in front of a crowd of AI judges

Working title "Verdict". Status: approved by the user. Hosting still open. Date: 2026-12-11.

## Intent

A quick way to settle small, real, recurring decisions, above all "Should I go
to the gym today?". Deciding alone, excuses win too easily. Here you argue your
side against an AI agent, and a fixed crowd of 11 AI judges votes on the
decision, like a small country holding a vote.

The AI has to be beatable, because nobody can win against a perfect AI. The
contest is made fair through human-like judges (different values, swayable,
with blind spots), not through an agent that argues badly on purpose. The
agent stays honest: it may agree with you, but it still names the downsides,
because the verdict is used as real advice.

It runs on the user's own Gemini API key, directly from their phone, so it
uses none of their Claude usage.

## Goals

1. One debate takes about two minutes on a phone.
2. The debate follows this flow (decided by the user):
   1. You pick a question. "Gym today?" is a saved favourite, one tap.
   2. The agent asks up to 2 quick questions (How did you sleep? Anything
      sore?), then says where it stands: against you, mixed, or with you.
   3. Round 1: you argue, the agent answers.
   4. Round 2: you argue, the agent answers.
   5. Round 3: the agent argues, you answer. You have the last word.
   6. The judges vote one by one, each with a one-line reason.
   7. Verdict, for example "GO 7 : 4".
3. A fixed group of 11 judges, the same people every time, each with their
   own criteria and their own way of being influenced.
4. It remembers: past debates and whether you followed the verdict feed into
   the next debate on the same question.
5. Any yes/no question works, not only the gym.
6. Installable on the phone's home screen; also works in a desktop browser.

## Non-goals (v1)

- Reminders or notifications ("Gym today?" at 17:00). A web app cannot do this
  reliably without a server.
- A live poll of the judges after every round (proposed in the conversation,
  not part of the user's final flow; candidate for later).
- Editing or adding judges in the app.
- Questions with more than two answers.
- Accounts, sync between devices, any server of our own.
- Statistics, streaks or charts beyond a simple history list.
- Voice input.

## Anti-goals (would make it a failure even if it works)

- **An agent that is weak on purpose.** You could then win the debate on a
  decision that is actually bad, and the verdict would mislead you.
- **A stacked crowd.** If the judges' make-up nearly always says GO (or nearly
  always SKIP), the debate no longer matters.
- **Judges favouring the AI for its style.** Language models prefer long,
  polished text. Both sides get the same length limit, the judges see
  "Speaker A / Speaker B" in random order, and they are told to judge the
  reasoning and ignore length and polish.
- **The agent inventing facts about you.** It uses only what you told it and
  the stored history.
- **The API key leaving the device** for anywhere other than Google, or ending
  up in the repository.
- **Losing what you typed** when a call fails or the app is closed.
- **Taking much longer than a few minutes.**

## Constraints

- **Gemini API, user's own key.** The free tier allows roughly 5 to 15
  requests per minute per Google Cloud project; Google no longer publishes
  fixed numbers, the exact limits are shown in Google AI Studio. The user's
  Gemini Plus subscription applies to the Gemini app and AI Studio, not to
  API keys, whose limits depend on the project's billing tier. A debate must
  therefore fit in about 6 calls.
- **Free-tier data use.** On the unpaid tier, Google may use submitted content
  to improve its products. Debates contain personal details (sleep, pain).
  The key setup screen says this once, in one sentence.
- **Models get retired** (the Gemini 2.5 models were shut down in October
  2026), so the model ID is a setting.
- **No server.** A static web app that calls the Gemini REST API directly from
  the browser.
- **Repository:** `MiketheCheeseDev/PROJECT-REPO-1`, private and empty. Free
  GitHub Pages hosting needs a public repository (see "Open: the user's
  call").

## Approaches considered

Where it runs:

1. **Phone web app, installable to the home screen (chosen).** Everything runs
   on the device; key and history stay in the browser; free static hosting;
   same tools as the user's departures app. Trade-off: it cannot remind you
   on its own.
2. **Chat bot (for example Telegram).** A chat suits a debate and it could send
   "Gym today?" by itself, but it needs a server running all the time, the key
   lives on that server, and there is more to maintain.
3. **Desktop app (Tauri), like the departures app.** Dropped: a quick daily
   check belongs on the phone.

How the judges vote:

- **All 11 judges in one call (chosen),** each returning their own vote and
  reason as structured JSON. Fast and well within the free-tier limits. Risk:
  judges sounding alike, countered by sharply different characters.
- **One call per judge.** More independent, but 11 calls per debate make the
  vote take one to two minutes on the free tier. Can be switched to later on a
  paid tier.

The user picked the phone web app. The single judging call is Claude's call.

## Decided by the user

- It is the user against one AI agent, not two agents against each other.
- It is for real decisions; the main example is "Should I go to the gym
  today?", a quick daily check.
- The agent is not forced to oppose the user. If it sees real benefit, it can
  agree and still name the negatives.
- A group of judges like a country: everyone has slightly different views,
  different criteria, and gets influenced differently.
- Judges and agent are imperfect, because nobody can win against a perfect AI.
- The seven-step flow above, including round 3 where the agent argues first.
- A phone web app.

## Calls made by Claude (open to correction)

### Stack

- **Svelte 5 + TypeScript + Vite,** as in the departures app.
- **Vitest** for unit tests, **Playwright** with mocked Gemini responses for an
  end-to-end test of a full debate. Tests never call the real API.
- **PWA:** web manifest and a small service worker so the app installs to the
  home screen and opens offline (a debate itself needs the network).
- **Gemini REST API** (`generateContent`) called with `fetch` and the key in the
  `x-goog-api-key` header; structured JSON output for the stance and the
  votes. No SDK needed.
- **localStorage** for key, settings, favourites, history and an unfinished
  debate.
- **UI in English** (the language of the conversation). The agent and the
  judges answer in the language the user writes in.

### Starting a debate

- **Your side.** After picking the question, you tap the side you lean to:
  GO / SKIP for the gym, YES / NO for other questions. This is needed so
  "against you / with you" and "you won / you lost" make sense. If you are
  undecided, you pick what you would do by default.
- **Context for the agent:** the question, your side, the current date,
  weekday and time, and the last 7 debates on the same question.
- **The agent's questions:** up to 2, possibly none. You answer them in one
  text box. Your answers are listed for the judges as "facts about the
  person".
- **Stance:** against you, mixed, or with you, plus one sentence why.

### Rounds

- **Length limit:** 280 characters per message, the same for both sides. You
  see a counter. The agent is told the limit; if it goes over, the app asks
  once more, then cuts at the last full sentence.
- **Agent rules:** honest; may agree; always names at least one downside of
  your side; uses only facts you gave and the history; plain sentences, no
  lists or headings.
- **Round 3:** the agent opens with its strongest point not yet made; you
  answer and have the last word.

### The judges

- **11 fixed characters** in a data file: name, age, job, what they value, what
  persuades them, what puts them off, and one soft spot (for example "falls
  for vivid examples", "impatient with excuses about the weather"). Swiss
  everyday names to fit the user.
- **Balanced crowd:** about a third lean toward effort and discipline, a third
  toward rest and listening to your body, a third practical or undecided
  (time, money, mood). Checked against a few test debates so neither GO nor
  SKIP wins almost always.
- **One call** returns, per judge, a vote and a reason of at most about 100
  characters. The judges see the transcript with Speaker A / Speaker B in
  random order and are not told which speaker is the human. They also see the
  facts and the history.
- **Reveal:** votes appear one by one (a short pause each), then the verdict:
  the decision, the count, and whether your side won. With 11 judges there is
  no tie.

### Memory

- Every finished debate is saved: date, question, your side, the agent's
  stance, the transcript, every vote and the verdict.
- When you start a question whose last verdict has no outcome yet, it first
  asks "Did you go?" ("Did you follow the verdict?" for other questions):
  Yes / No / Skip.
- A simple history list per question; "Clear history" in settings.
- An unfinished debate is saved after every step and resumes when you reopen
  the app.

### Settings

- **Gemini API key:** enter, replace, remove; a link to Google AI Studio and the
  one-sentence note on free-tier data use. Without a key, the app opens on
  this screen.
- **Model ID:** default is the current Gemini Flash model at build time.
- **Favourites:** add and remove questions; "Gym today?" is there by default.

### Errors and limits

- **Rate limit (HTTP 429):** a short countdown, one automatic retry, then a
  retry button.
- **Invalid key:** a clear message with a link to settings.
- **Network error:** a retry button. Nothing typed is lost.

### Screen

Phone portrait first, one screen per debate, chat-like:

```
┌──────────────────────────────┐
│ Gym today?        you: SKIP  │
│ Agent: MIXED                 │
├──────────────────────────────┤
│ Agent: How did you sleep?    │
│ You:   Badly, 5 hours.       │
│ Agent: Rest is fine, but you │
│        skipped Tuesday too.  │
│ ...                          │
├──────────────────────────────┤
│ Round 2 of 3        212/280  │
│ [ your argument...    ] [➤]  │
└──────────────────────────────┘

Verdict screen:
  Petra (nurse)        GO    two skips become a habit
  Jonas (student)      SKIP  slept 5 h, rest wins
  ...
  GO 7 : 4   ·   you lost this one
  [ Did you go? asked next time ]
```

### Build and delivery

- GitHub Actions on every push: type check, unit tests, Playwright test, build.
- Deployment to static hosting, depending on the hosting decision below.
- The key is never in the repository; tests use a fake key.

## Open: the user's call

- **Hosting.** The repository is private. Free GitHub Pages needs it to be
  public (the code holds no secrets; key and history stay on the phone).
  Alternatives: a free Cloudflare Pages account connected to the private
  repository, or a paid GitHub plan.

## Left to the builder

- Exact prompts and JSON schemas.
- The 11 characters in detail, within the balance rule above.
- Colours, typography and animations within "quick, clean, phone first".
- Wording of all labels, empty and error states.
- Project structure and component breakdown.
- App name and icon (working title "Verdict").
