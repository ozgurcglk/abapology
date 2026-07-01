import { createLineRegexRule } from '../helpers';

export const abapSec002ExecSql = createLineRegexRule({
  id: 'ABAP-SEC-002',
  title: 'Native SQL EXEC SQL usage',
  severity: 'high',
  category: 'injection',
  description: 'Native SQL bypasses many Open SQL safety checks and portability guarantees.',
  cwe: 'CWE-89',
  pattern: /\bEXEC\s+SQL\b/iu,
  message: 'Native SQL EXEC SQL detected. Review for injection and authorization risks.',
  suggestion: 'Prefer Open SQL/CDS. If unavoidable, validate all input and document the exception.'
});
