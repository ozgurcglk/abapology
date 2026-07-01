import { createLineRegexRule } from '../helpers';

export const abapSec001DynamicWhere = createLineRegexRule({
  id: 'ABAP-SEC-001',
  title: 'Dynamic WHERE clause may allow SQL injection',
  severity: 'high',
  category: 'injection',
  description: 'Dynamic WHERE conditions should be validated or escaped before use.',
  cwe: 'CWE-89',
  pattern: /\bWHERE\s*\(/iu,
  message: 'Dynamic WHERE clause detected. Validate or escape dynamic SQL conditions.',
  suggestion: 'Use parameterized Open SQL where possible and validate dynamic fragments with CL_ABAP_DYN_PRG.'
});
