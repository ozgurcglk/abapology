import { createLineRegexRule } from '../helpers';

export const abapSec005CallTransactionNoAuth = createLineRegexRule({
  id: 'ABAP-SEC-005',
  title: 'CALL TRANSACTION without authority check',
  severity: 'high',
  category: 'authorization',
  description: 'Skipping authorization checks can expose privileged transactions.',
  cwe: 'CWE-862',
  pattern: /\bCALL\s+TRANSACTION\b.*\bWITHOUT\s+AUTHORITY-CHECK\b/iu,
  message: 'CALL TRANSACTION WITHOUT AUTHORITY-CHECK detected.',
  suggestion: 'Remove WITHOUT AUTHORITY-CHECK or perform an explicit AUTHORITY-CHECK before the call.'
});
