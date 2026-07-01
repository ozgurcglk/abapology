import { createLineRegexRule } from '../helpers';

export const abapSec009CallTransformation = createLineRegexRule({
  id: 'ABAP-SEC-009',
  title: 'CALL TRANSFORMATION XML processing should be reviewed',
  severity: 'medium',
  category: 'xml',
  description: 'XML transformation inputs should be constrained to reduce parser and external entity risks.',
  cwe: 'CWE-611',
  pattern: /\bCALL\s+TRANSFORMATION\b/iu,
  message: 'CALL TRANSFORMATION detected. Review XML input trust boundary and parser options.',
  suggestion: 'Validate XML input, reject external entities where applicable, and avoid processing untrusted XML.'
});
