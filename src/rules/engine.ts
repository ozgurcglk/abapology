import type * as vscode from 'vscode';

import type { Finding } from '../findings/types';
import { createRuleDocument } from './helpers';
import type { Rule } from './types';

export class RuleEngine {
  public constructor(private readonly rules: readonly Rule[]) {}

  public run(uri: vscode.Uri, text: string, enabledRuleIds: readonly string[]): readonly Finding[] {
    const enabled = new Set(enabledRuleIds);
    const activeRules = enabled.size === 0 ? this.rules : this.rules.filter((rule) => enabled.has(rule.id));
    const document = createRuleDocument(uri.toString(), text);
    const suppressions = collectSuppressions(text);

    return activeRules.flatMap((rule) =>
      rule.match(document).filter((finding) => !isSuppressed(suppressions, finding.ruleId, finding.line)).map((finding) => {
        const result: Finding = {
          id: `${uri.toString()}#${finding.ruleId}:${finding.line}`,
          uri,
          source: 'rule',
          ruleId: finding.ruleId,
          title: finding.title,
          severity: finding.severity,
          line: finding.line,
          message: finding.message,
          category: finding.category,
          ...(finding.endLine ? { endLine: finding.endLine } : {}),
          ...(finding.cwe ? { cwe: finding.cwe } : {}),
          ...(finding.suggestion ? { suggestion: finding.suggestion } : {})
        };
        return Object.freeze(result);
      })
    );
  }
}

function collectSuppressions(text: string): ReadonlyMap<number, ReadonlySet<string>> {
  const suppressions = new Map<number, ReadonlySet<string>>();
  const lines = text.split(/\r?\n/u);
  const pattern = /abapology-ignore:\s*([A-Z0-9-_,\s]+)/iu;

  lines.forEach((line, index) => {
    const match = pattern.exec(line);
    const rawRuleIds = match?.[1];
    if (!rawRuleIds) {
      return;
    }

    const ruleIds = rawRuleIds.split(/[\s,]+/u).map((ruleId) => ruleId.trim().toUpperCase()).filter(Boolean);
    if (ruleIds.length === 0) {
      return;
    }

    suppressions.set(index + 1, new Set(ruleIds));
  });

  return suppressions;
}

function isSuppressed(suppressions: ReadonlyMap<number, ReadonlySet<string>>, ruleId: string, line: number): boolean {
  const currentLineRules = suppressions.get(line);
  const previousLineRules = suppressions.get(line - 1);
  return Boolean(currentLineRules?.has(ruleId) || currentLineRules?.has('ALL') || previousLineRules?.has(ruleId) || previousLineRules?.has('ALL'));
}
