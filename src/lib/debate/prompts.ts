export type PromptTask = 'questions' | 'stance' | 'reply' | 'opening' | 'judges';

export interface Prompt {
  task: PromptTask;
  system: string;
  user: string;
  schema: object;
}
