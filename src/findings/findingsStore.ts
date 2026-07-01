import * as vscode from 'vscode';

import type { Finding } from './types';

export class FindingsStore implements vscode.Disposable {
  private readonly findingsByUri = new Map<string, readonly Finding[]>();
  private readonly changeEmitter = new vscode.EventEmitter<void>();

  public readonly onDidChange = this.changeEmitter.event;

  public set(uri: vscode.Uri, findings: readonly Finding[]): void {
    this.findingsByUri.set(uri.toString(), Object.freeze([...findings]));
    this.changeEmitter.fire();
  }

  public clear(uri?: vscode.Uri): void {
    if (uri) {
      this.findingsByUri.delete(uri.toString());
    } else {
      this.findingsByUri.clear();
    }
    this.changeEmitter.fire();
  }

  public get(uri: vscode.Uri): readonly Finding[] {
    return this.findingsByUri.get(uri.toString()) ?? [];
  }

  public all(): readonly Finding[] {
    return [...this.findingsByUri.values()].flat();
  }

  public dispose(): void {
    this.changeEmitter.dispose();
    this.findingsByUri.clear();
  }
}
