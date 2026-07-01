import { createLineRegexRule } from '../helpers';

export const abapSec004HardcodedCredential = createLineRegexRule({
  id: 'ABAP-SEC-004',
  title: 'Hardcoded credential candidate',
  severity: 'critical',
  category: 'secret',
  description: 'Credentials and secrets must not be hardcoded in ABAP source code.',
  cwe: 'CWE-798',
  pattern: /\b(?:pass(?:word)?|pwd|secret|token|api[_-]?key)\b[^=\r\n]*?(?:=|\bVALUE\b)\s*['`][^'`\r\n]{3,}['`]/iu,
  message: 'Hardcoded credential-like assignment detected.',
  suggestion: 'Move secrets to secure storage and never commit them to source control.'
});
