import type * as vscode from 'vscode';

export class TimeoutError extends Error {
  public constructor(message: string) {
    super(message);
    this.name = 'TimeoutError';
  }
}

export async function withTimeout<T>(
  factory: () => Promise<T>,
  timeoutMs: number,
  token?: vscode.CancellationToken
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) {
        return;
      }
      settled = true;
      reject(new TimeoutError(`Operation timed out after ${timeoutMs}ms.`));
    }, timeoutMs);

    const onCancel = token?.onCancellationRequested(() => {
      if (settled) {
        return;
      }
      settled = true;
      clearTimeout(timer);
      reject(new Error('Operation cancelled.'));
    });

    factory().then(
      (value) => {
        if (settled) {
          return;
        }
        settled = true;
        clearTimeout(timer);
        onCancel?.dispose();
        resolve(value);
      },
      (error: unknown) => {
        if (settled) {
          return;
        }
        settled = true;
        clearTimeout(timer);
        onCancel?.dispose();
        reject(error instanceof Error ? error : new Error(String(error)));
      }
    );
  });
}
