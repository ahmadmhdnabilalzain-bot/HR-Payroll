export interface HookStep {
  name: string;
  args: string[];
}
export function plan(staged: string[]): HookStep[];
