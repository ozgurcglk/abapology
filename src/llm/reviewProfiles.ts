export type ReviewProfileId = 'full' | 'security' | 'bestPractice' | 'logic';

export interface ReviewProfile {
  readonly id: ReviewProfileId;
  readonly title: string;
  readonly description: string;
  readonly instructionBlocks: readonly string[];
}

const SECURITY_BLOCK = `Security review:
- Find real authorization, injection, data-protection, and dangerous-coding risks.
- Check dynamic SQL/WHERE, EXEC SQL, generated code, dynamic RFC destinations, CALL TRANSACTION, file/dataset access, transformations/XML, deserialization, cross-client access, sensitive data exposure, hardcoded secrets, debug/backdoor code, and empty/silent exception handling.
- Treat AUTHORITY-CHECK in callers, wrappers, or other listed units as valid context. Do not flag a callee as missing authorization when the project context shows a required check is enforced before reaching it.`;

const LOGIC_BLOCK = `Logic and correctness review:
- Find likely functional bugs, missing return-code/message handling, wrong condition ordering, unchecked sy-subrc, incorrect exception flow, unsafe assumptions about optional data, off-by-one/range mistakes, transaction-boundary errors, and inconsistent update/rollback behavior.
- Prefer high-confidence findings tied to concrete code paths. Avoid speculative style comments in this block.`;

const BEST_PRACTICE_BLOCK = `ABAP best-practice review:
- Prefer explicit field lists over SELECT *, key-aware reads, deterministic ORDER BY where result order matters, and modern Open SQL idioms.
- Watch for inefficient LOOP/READ patterns, avoid needless INTO CORRESPONDING misuse, prefer LOOP ... ASSIGNING or references where appropriate, use string templates/constructor expressions when clearer, and keep COMMIT/ROLLBACK discipline explicit.
- Prefer cohesive OO APIs over procedural/global state patterns where the local code design makes that actionable.`;

const STYLE_BLOCK = `Style and maintainability review:
- Check naming clarity, method size/cohesion, duplicated logic, overly broad TRY/CATCH blocks, magic literals, unclear messages, excessive comments, and readability issues.
- Keep suggestions practical and specific. Do not report purely subjective preferences unless they affect maintainability.`;

export const REVIEW_PROFILES: readonly ReviewProfile[] = Object.freeze([
  Object.freeze({
    id: 'full',
    title: 'Full review',
    description: 'Security, logic, best-practice, and style review',
    instructionBlocks: Object.freeze([SECURITY_BLOCK, LOGIC_BLOCK, BEST_PRACTICE_BLOCK, STYLE_BLOCK])
  }),
  Object.freeze({
    id: 'security',
    title: 'Security review',
    description: 'Authorization, injection, data protection, and dangerous coding',
    instructionBlocks: Object.freeze([SECURITY_BLOCK])
  }),
  Object.freeze({
    id: 'bestPractice',
    title: 'Best-practice review',
    description: 'ABAP style, naming, conventions, and maintainability',
    instructionBlocks: Object.freeze([BEST_PRACTICE_BLOCK, STYLE_BLOCK])
  }),
  Object.freeze({
    id: 'logic',
    title: 'Logic review',
    description: 'Correctness, error handling, and functional bugs',
    instructionBlocks: Object.freeze([LOGIC_BLOCK])
  })
]);

const DEFAULT_PROFILE = REVIEW_PROFILES[0] as ReviewProfile;

export function getReviewProfile(id: ReviewProfileId): ReviewProfile {
  return REVIEW_PROFILES.find((profile) => profile.id === id) ?? DEFAULT_PROFILE;
}

export function isReviewProfileId(value: string): value is ReviewProfileId {
  return REVIEW_PROFILES.some((profile) => profile.id === value);
}
