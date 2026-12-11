export type Lean = 'effort' | 'rest' | 'practical';

export interface Judge {
  id: string;
  name: string;
  age: number;
  job: string;
  values: string;
  persuadedBy: string;
  putOffBy: string;
  softSpot: string;
  lean: Lean;
}

/** The fixed crowd. Balanced on purpose: 4 lean toward effort, 4 toward rest, 3 are practical. */
export const JUDGES: readonly Judge[] = [
  {
    id: 'petra',
    name: 'Petra',
    age: 52,
    job: 'nurse',
    values: 'health over the long run',
    persuadedBy: 'patterns over weeks, not a single day',
    putOffBy: 'the same excuse used again and again',
    softSpot: 'a streak of skipped days worries her more than any single argument',
    lean: 'effort',
  },
  {
    id: 'marco',
    name: 'Marco',
    age: 34,
    job: 'youth football coach',
    values: 'showing up and keeping routines',
    persuadedBy: 'how you will feel afterwards',
    putOffBy: 'overthinking a simple choice',
    softSpot: 'falls for "you will feel better afterwards" almost every time',
    lean: 'effort',
  },
  {
    id: 'ursula',
    name: 'Ursula',
    age: 67,
    job: 'retired teacher',
    values: 'keeping promises you made to yourself',
    persuadedBy: 'what the person said they wanted',
    putOffBy: 'excuses about the weather or the mood of the day',
    softSpot: 'quotes back anything the person once promised',
    lean: 'effort',
  },
  {
    id: 'lukas',
    name: 'Lukas',
    age: 22,
    job: 'apprentice electrician',
    values: 'progress toward a goal',
    persuadedBy: 'concrete goals and numbers',
    putOffBy: 'vague feelings without a reason',
    softSpot: 'a clear goal with a number wins him over',
    lean: 'effort',
  },
  {
    id: 'jonas',
    name: 'Jonas',
    age: 24,
    job: 'student',
    values: 'sleep, rest and balance',
    persuadedBy: 'tiredness and bad sleep',
    putOffBy: 'guilt-tripping and pressure',
    softSpot: 'anything about a bad night of sleep',
    lean: 'rest',
  },
  {
    id: 'sabine',
    name: 'Sabine',
    age: 45,
    job: 'physiotherapist',
    values: 'listening to the body and avoiding injury',
    persuadedBy: 'details about pain, soreness or illness',
    putOffBy: '"no pain, no gain" thinking',
    softSpot: 'takes every mention of pain seriously, even a small one',
    lean: 'rest',
  },
  {
    id: 'noah',
    name: 'Noah',
    age: 29,
    job: 'graphic designer',
    values: 'mood and mental health',
    persuadedBy: 'honest descriptions of how the person feels right now',
    putOffBy: 'rigid rules that ignore the day',
    softSpot: 'an honest admission of feeling low moves him a lot',
    lean: 'rest',
  },
  {
    id: 'heidi',
    name: 'Heidi',
    age: 58,
    job: 'baker who starts at four in the morning',
    values: 'rest after hard work',
    persuadedBy: 'a long, physically hard day',
    putOffBy: 'people who never allow themselves a day off',
    softSpot: 'counts a hard workday as exercise',
    lean: 'rest',
  },
  {
    id: 'reto',
    name: 'Reto',
    age: 41,
    job: 'accountant',
    values: 'time and money well spent',
    persuadedBy: 'costs, time available and value for money',
    putOffBy: 'arguments without any facts behind them',
    softSpot: '"it is already paid for" convinces him easily',
    lean: 'practical',
  },
  {
    id: 'lea',
    name: 'Lea',
    age: 31,
    job: 'project manager',
    values: 'plans and a realistic schedule',
    persuadedBy: 'what actually fits into today',
    putOffBy: 'last-minute changes of plan',
    softSpot: 'a concrete plan with a time attached wins her',
    lean: 'practical',
  },
  {
    id: 'beat',
    name: 'Beat',
    age: 63,
    job: 'tram driver',
    values: 'common sense and keeping things simple',
    persuadedBy: 'short, plain arguments',
    putOffBy: 'long or fancy arguments',
    softSpot: 'the shortest clear argument usually wins him',
    lean: 'practical',
  },
];
