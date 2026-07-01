import type { Rule, RuleDocument, RuleFinding } from '../types';
import { stripAbapComment } from '../helpers';

const criticalTablePattern = /\b(?:FROM|UPDATE|DELETE\s+FROM)\s+(USR02|USR21|AGR_USERS|AGR_1251|TSTC|TSTCA|PA0001|PA0002|BKPF|BSEG)\b/iu;
const authorityCheckPattern = /\bAUTHORITY-CHECK\s+OBJECT\b/iu;
const boundaryPattern = /^\s*(?:FORM|ENDFORM|METHOD|ENDMETHOD|FUNCTION|ENDFUNCTION)\b/iu;

export const abapSec003MissingAuthorityCheck: Rule = Object.freeze({
  id: 'ABAP-SEC-003',
  title: 'Critical table access without nearby AUTHORITY-CHECK',
  severity: 'high',
  category: 'authorization',
  description: 'Critical table access should be protected by an explicit authorization check in the same local block.',
  cwe: 'CWE-862',
  match(document: RuleDocument): readonly RuleFinding[] {
    const findings: RuleFinding[] = [];
    const sanitized = document.lines.map(stripAbapComment);

    sanitized.forEach((line, index) => {
      if (!criticalTablePattern.test(line)) {
        return;
      }

      const start = findBlockStart(sanitized, index);
      const end = findBlockEnd(sanitized, index);
      const block = sanitized.slice(start, end + 1).join('\n');
      if (authorityCheckPattern.test(block)) {
        return;
      }

      findings.push(Object.freeze({
        ruleId: 'ABAP-SEC-003',
        title: 'Critical table access without nearby AUTHORITY-CHECK',
        severity: 'high',
        category: 'authorization',
        line: index + 1,
        message: 'Critical table access detected without AUTHORITY-CHECK in the same FORM/METHOD/FUNCTION block.',
        cwe: 'CWE-862',
        suggestion: 'Add an explicit AUTHORITY-CHECK before accessing critical tables or document the controlled access path.'
      }));
    });

    return findings;
  }
});

function findBlockStart(lines: readonly string[], index: number): number {
  for (let i = index; i >= 0; i -= 1) {
    if (boundaryPattern.test(lines[i] ?? '')) {
      return i;
    }
  }
  return Math.max(0, index - 20);
}

function findBlockEnd(lines: readonly string[], index: number): number {
  for (let i = index; i < lines.length; i += 1) {
    if (i !== index && boundaryPattern.test(lines[i] ?? '')) {
      return i;
    }
  }
  return Math.min(lines.length - 1, index + 20);
}
