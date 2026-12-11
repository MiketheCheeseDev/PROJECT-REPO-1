export type Side = 'yes' | 'no';
export type Stance = 'against' | 'mixed' | 'with';
export type Outcome = 'yes' | 'no' | 'skipped';

export type Phase =
  | 'questions'
  | 'answers'
  | 'stance'
  | 'r1-user'
  | 'r1-agent'
  | 'r2-user'
  | 'r2-agent'
  | 'r3-agent'
  | 'r3-user'
  | 'judging'
  | 'done';

export interface Question {
  text: string;
  yesLabel: string;
  noLabel: string;
  outcomeQuestion: string;
}

export interface Turn {
  round: 1 | 2 | 3;
  speaker: 'user' | 'agent';
  text: string;
}

export interface Vote {
  judgeId: string;
  vote: Side;
  reason: string;
}

export interface Verdict {
  decision: Side;
  yes: number;
  no: number;
  userWon: boolean;
}

export interface Debate {
  id: string;
  startedAt: string;
  question: Question;
  side: Side;
  humanSpeaker: 'A' | 'B';
  agentQuestions: string[];
  facts: string;
  stance?: { stance: Stance; reason: string };
  turns: Turn[];
  phase: Phase;
  votes?: Vote[];
  verdict?: Verdict;
  outcome?: Outcome;
  /** What the person has typed for their current turn but not sent yet. */
  draft?: string;
}

export interface HistorySummary {
  date: string;
  side: Side;
  verdict: Verdict;
  outcome?: Outcome;
}
