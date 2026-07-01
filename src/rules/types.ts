import type { FindingSeverity } from '../findings/types';

export interface RuleDocument {
  readonly uri: string;
  readonly text: string;
  readonly lines: readonly string[];
}

export interface RuleFinding {
  readonly ruleId: string;
  readonly title: string;
  readonly severity: FindingSeverity;
  readonly category: string;
  readonly line: number;
  readonly endLine?: number;
  readonly message: string;
  readonly cwe?: string;
  readonly suggestion?: string;
}

export interface Rule {
  readonly id: string;
  readonly title: string;
  readonly severity: FindingSeverity;
  readonly category: string;
  readonly description: string;
  readonly cwe?: string;
  readonly match: (document: RuleDocument) => readonly RuleFinding[];
}
