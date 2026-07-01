import type { Rule, RuleDocument, RuleFinding } from '../types';
import { stripAbapComment } from '../helpers';

const catchPattern = /\bCATCH\b/iu;
const endTryPattern = /\bENDTRY\b/iu;
const nonEmptyStatementPattern = /\b(?:RAISE|MESSAGE|RETURN|EXIT|CONTINUE|ASSERT|LOG-|BAL_LOG|WRITE|CALL\s+METHOD)\b/iu;

export const abapSec011EmptyCatch: Rule = Object.freeze({
  id: 'ABAP-SEC-011',
  title: 'Empty or weak CATCH block',
  severity: 'low',
  category: 'error-handling',
  description: 'Ignoring exceptions can hide security-relevant failures and inconsistent state.',
  cwe: 'CWE-391',
  match(document: RuleDocument): readonly RuleFinding[] {
    const findings: RuleFinding[] = [];
    const sanitized = document.lines.map(stripAbapComment);

    sanitized.forEach((line, index) => {
      if (!catchPattern.test(line)) {
        return;
      }

      const end = findEndTry(sanitized, index);
      const body = sanitized.slice(index + 1, end).map((item) => item.trim()).filter(Boolean);
      const hasMeaningfulStatement = body.some((item) => nonEmptyStatementPattern.test(item));
      if (body.length > 0 && hasMeaningfulStatement) {
        return;
      }

      findings.push(Object.freeze({
        ruleId: 'ABAP-SEC-011',
        title: 'Empty or weak CATCH block',
        severity: 'low',
        category: 'error-handling',
        line: index + 1,
        message: 'CATCH block appears empty or ignores the exception.',
        cwe: 'CWE-391',
        suggestion: 'Log, rethrow, or handle exceptions explicitly. Do not silently ignore security-relevant failures.'
      }));
    });

    return findings;
  }
});

function findEndTry(lines: readonly string[], start: number): number {
  for (let i = start + 1; i < lines.length; i += 1) {
    if (endTryPattern.test(lines[i] ?? '')) {
      return i;
    }
  }
  return Math.min(lines.length, start + 10);
}
