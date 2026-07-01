import { createLineRegexRule } from '../helpers';

export const abapSec007DynamicCodeGeneration = createLineRegexRule({
  id: 'ABAP-SEC-007',
  title: 'Dynamic code generation or report insertion',
  severity: 'critical',
  category: 'code-injection',
  description: 'Dynamic code generation can lead to code injection and unauthorized behavior.',
  cwe: 'CWE-94',
  pattern: /\b(?:INSERT\s+REPORT|GENERATE\s+SUBROUTINE\s+POOL)\b/iu,
  message: 'Dynamic ABAP code generation detected.',
  suggestion: 'Avoid runtime code generation. If unavoidable, strictly constrain input and require security review.'
});
