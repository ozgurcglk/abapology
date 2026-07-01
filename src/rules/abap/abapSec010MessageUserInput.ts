import { createLineRegexRule } from '../helpers';

export const abapSec010MessageUserInput = createLineRegexRule({
  id: 'ABAP-SEC-010',
  title: 'MESSAGE may expose unsanitized user input',
  severity: 'low',
  category: 'xss',
  description: 'Messages rendered in UI contexts can expose unsanitized user-controlled content.',
  cwe: 'CWE-79',
  pattern: /\bMESSAGE\b[^.\r\n]*\b(?:parameters|select-options|sy-ucomm|request|query|input|lv_[a-z0-9_]+)\b/iu,
  message: 'MESSAGE statement may include user-controlled data. Review output encoding in UI context.',
  suggestion: 'Avoid echoing raw user input. Encode or map values to controlled messages.'
});
