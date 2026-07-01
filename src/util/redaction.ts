const secretAssignmentPattern = /\b(pass(word)?|pwd|secret|token|api[_-]?key)\b\s*=\s*(['"])[^'"\r\n]{3,}\3/giu;

export function redactSecrets(value: string): string {
  return value.replace(secretAssignmentPattern, (_match, key: string) => `${key} = '<REDACTED>'`);
}

export function escapeForPrompt(value: string): string {
  return value.replaceAll('</USER_CODE>', '<\\/USER_CODE>');
}
