# Verdict

Argue a daily decision, like "Should I go to the gym today?", against an honest AI agent. A crowd of 11 AI judges votes on it.

**App:** https://mikethecheesedev.github.io/PROJECT-REPO-1/

## How it works

1. Pick a question ("Gym today?" is saved as a favourite) and the side you lean to.
2. The agent asks up to two quick questions and says where it stands: against you, mixed, or with you.
3. Three short rounds, 280 characters each. In round 3 the agent speaks first, so you have the last word.
4. Eleven judges, each with their own values and soft spots, vote one by one.
5. Next time it asks whether you followed the verdict, and remembers.

## Your Gemini key

The app runs on your own Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey). The key and your history stay in your browser on your device and are only sent to Google. On Google's free tier, what you send may be used to improve Google's products.

## Install on your phone

Open the app link in your phone's browser, then choose "Add to Home Screen" (Safari) or "Install app" (Chrome).

## Development

```bash
npm install
npm run dev      # local server on http://localhost:5173
npm test         # unit tests
npm run e2e      # end-to-end tests with a mocked Gemini
npm run build    # static build in dist/
```

Every push runs the tests; a push to `main` publishes the app to GitHub Pages.
