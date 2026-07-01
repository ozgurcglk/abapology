import { createLineRegexRule } from '../helpers';

export const abapSec012ClientSpecified = createLineRegexRule({
  id: 'ABAP-SEC-012',
  title: 'Cross-client access with CLIENT SPECIFIED',
  severity: 'medium',
  category: 'authorization',
  description: 'CLIENT SPECIFIED can bypass normal client isolation expectations.',
  cwe: 'CWE-284',
  pattern: /\bCLIENT\s+SPECIFIED\b/iu,
  message: 'CLIENT SPECIFIED detected. Review cross-client access authorization.',
  suggestion: 'Avoid cross-client access unless strictly required and protected by authorization checks.'
});
