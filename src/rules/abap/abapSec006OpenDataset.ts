import { createLineRegexRule } from '../helpers';

export const abapSec006OpenDataset = createLineRegexRule({
  id: 'ABAP-SEC-006',
  title: 'OPEN DATASET path should be reviewed',
  severity: 'medium',
  category: 'file-io',
  description: 'OPEN DATASET can expose filesystem paths or write attacker-controlled data when path input is not constrained.',
  cwe: 'CWE-22',
  pattern: /\bOPEN\s+DATASET\b/iu,
  message: 'OPEN DATASET detected. Review path source, authorization, and file mode.',
  suggestion: 'Use allowlisted directories, validate filenames, and avoid user-controlled absolute paths.'
});
