import type * as vscode from 'vscode';

export type FindingSeverity = 'critical' | 'high' | 'medium' | 'low' | 'info';
export type FindingSource = 'rule' | 'llm';

export interface FindingEnrichment {
  readonly explanation: string;
  readonly impact: string;
  readonly suggestedFix: string;
  readonly codeExample?: string;
}

export interface Finding {
  readonly id: string;
  readonly uri: vscode.Uri;
  readonly source: FindingSource;
  readonly ruleId: string;
  readonly title: string;
  readonly severity: FindingSeverity;
  readonly line: number;
  readonly endLine?: number;
  readonly message: string;
  readonly category?: string;
  readonly cwe?: string;
  readonly suggestion?: string;
  readonly enrichment?: FindingEnrichment;
}
