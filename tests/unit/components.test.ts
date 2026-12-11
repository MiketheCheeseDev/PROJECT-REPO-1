// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { afterEach, describe, expect, it } from 'vitest';
import Bubble from '../../src/components/Bubble.svelte';
import Composer from '../../src/components/Composer.svelte';
import ErrorNotice from '../../src/components/ErrorNotice.svelte';
import Screen from '../../src/components/Screen.svelte';
import Thinking from '../../src/components/Thinking.svelte';

const body = createRawSnippet(() => ({ render: () => '<p>content</p>' }));
const noop = () => {};

afterEach(cleanup);

describe('Screen', () => {
  it('renders one h1 with the title and no back button by default', () => {
    render(Screen, { title: 'Verdict', children: body });
    expect(screen.getAllByRole('heading', { level: 1 }).map((h) => h.textContent)).toEqual(['Verdict']);
    expect(screen.queryByRole('button', { name: 'Back' })).toBeNull();
    expect(screen.getByRole('main')).toBeTruthy();
  });

  it('shows a back button when it can go back', () => {
    render(Screen, { title: 'History', onBack: noop, children: body });
    expect(screen.getByRole('button', { name: 'Back' })).toBeTruthy();
  });
});

describe('Thinking', () => {
  it('announces that the agent is thinking', () => {
    render(Thinking);
    expect(screen.getByRole('status').textContent).toContain('Thinking…');
  });
});

describe('ErrorNotice', () => {
  it('counts down without a retry button', () => {
    render(ErrorNotice, { status: { kind: 'cooldown', secondsLeft: 3 }, onRetry: noop, onSettings: noop });
    expect(screen.getByRole('status').textContent).toContain('Waiting for Gemini… 3 s');
    expect(screen.queryByRole('button', { name: 'Retry' })).toBeNull();
  });

  it('offers retry and settings for a refused key', () => {
    render(ErrorNotice, { status: { kind: 'error', error: 'bad_key' }, onRetry: noop, onSettings: noop });
    expect(screen.getByRole('alert').textContent).toContain('API key');
    expect(screen.getByRole('button', { name: 'Retry' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Open settings' })).toBeTruthy();
  });

  it('says Gemini is busy without blaming the connection or a rate limit', () => {
    render(ErrorNotice, { status: { kind: 'error', error: 'rate_limit' }, onRetry: noop, onSettings: noop });
    expect(screen.getByRole('alert').textContent).toContain('Gemini is busy right now. Try again in a moment.');
  });

  it('says the daily quota is used up and offers settings', () => {
    render(ErrorNotice, { status: { kind: 'error', error: 'quota' }, onRetry: noop, onSettings: noop });
    expect(screen.getByRole('alert').textContent).toContain('free daily limit');
    expect(screen.getByRole('button', { name: 'Open settings' })).toBeTruthy();
  });

  it('shows nothing while all is well', () => {
    const { container } = render(ErrorNotice, { status: { kind: 'idle' }, onRetry: noop, onSettings: noop });
    expect(container.textContent?.trim()).toBe('');
  });
});

describe('Bubble', () => {
  it('shows the text without a leading space and names the speaker for screen readers', () => {
    const { container } = render(Bubble, { speaker: 'user', text: 'Hi' });
    const li = container.querySelector('li')!;
    const visible = [...li.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE).map((n) => n.textContent).join('');
    expect(visible).toBe('Hi');
    expect(li.textContent).toBe('You: Hi');
  });
});

describe('Composer', () => {
  it('starts from the saved draft and reports what is typed', async () => {
    const typed: string[] = [];
    render(Composer, { label: 'Your argument', onSend: noop, disabled: false, draft: 'I am ti', onDraft: (t: string) => typed.push(t) });
    const box = screen.getByRole('textbox', { name: 'Your argument' }) as HTMLTextAreaElement;
    expect(box.value).toBe('I am ti');
    await fireEvent.input(box, { target: { value: 'I am tired' } });
    expect(typed).toEqual(['I am tired']);
  });
});
