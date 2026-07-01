import { createLineRegexRule } from '../helpers';

export const abapSec008DynamicDestination = createLineRegexRule({
  id: 'ABAP-SEC-008',
  title: 'Dynamic RFC destination should be reviewed',
  severity: 'medium',
  category: 'rfc',
  description: 'Dynamic RFC destinations can route calls to unintended systems if not allowlisted.',
  cwe: 'CWE-284',
  pattern: /\bCALL\s+FUNCTION\b.*\bDESTINATION\s+\(/iu,
  message: 'Dynamic CALL FUNCTION DESTINATION detected.',
  suggestion: 'Use an allowlist of RFC destinations and validate authorization before remote calls.'
});
