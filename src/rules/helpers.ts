import type { Rule, RuleDocument, RuleFinding } from './types';

const MAX_LINE_LENGTH = 4_000;

export function createRuleDocument(uri: string, text: string): RuleDocument {
  return Object.freeze({ uri, text, lines: Object.freeze(text.split(/\r?\n/u)) });
}

export function stripAbapComment(line: string): string {
  const safeLine = line.length > MAX_LINE_LENGTH ? line.slice(0, MAX_LINE_LENGTH) : line;
  const trimmed = safeLine.trimStart();
  if (trimmed.startsWith('*')) {
    return '';
  }

  const quoteIndex = safeLine.indexOf('"');
  if (quoteIndex < 0) {
    return safeLine;
  }

  return safeLine.slice(0, quoteIndex);
}

export function createLineRegexRule(options: {
  readonly id: string;
  readonly title: string;
  readonly severity: Rule['severity'];
  readonly category: string;
  readonly description: string;
  readonly cwe?: string;
  readonly pattern: RegExp;
  readonly message: string;
  readonly suggestion?: string;
}): Rule {
  const rule: Rule = {
    id: options.id,
    title: options.title,
    severity: options.severity,
    category: options.category,
    description: options.description,
    match(document: RuleDocument): readonly RuleFinding[] {
      const findings: RuleFinding[] = [];
      document.lines.forEach((line: string, index: number) => {
        const code = stripAbapComment(line);
        if (options.pattern.test(code)) {
          const finding: RuleFinding = {
            ruleId: options.id,
            title: options.title,
            severity: options.severity,
            category: options.category,
            line: index + 1,
            message: options.message,
            ...(options.cwe ? { cwe: options.cwe } : {}),
            ...(options.suggestion ? { suggestion: options.suggestion } : {})
          };
          findings.push(Object.freeze(finding));
        }
      });
      return findings;
    },
    ...(options.cwe ? { cwe: options.cwe } : {})
  };

  return Object.freeze(rule);
}
