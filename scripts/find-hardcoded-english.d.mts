export interface Hit { file: string; line: number; text: string }
export function findInSource(text: string, file?: string): Promise<Hit[]>;
export function scan(dir?: string): Promise<Hit[]>;
