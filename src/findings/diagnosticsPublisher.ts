import * as vscode from 'vscode';

import type { FindingsStore } from './findingsStore';
import type { Finding, FindingSeverity } from './types';

export class DiagnosticsPublisher implements vscode.Disposable {
  private readonly collection = vscode.languages.createDiagnosticCollection('abapology');
  private readonly subscription: vscode.Disposable;

  public constructor(private readonly findingsStore: FindingsStore) {
    this.subscription = this.findingsStore.onDidChange(() => this.publish());
  }

  public dispose(): void {
    this.subscription.dispose();
    this.collection.dispose();
  }

  private publish(): void {
    this.collection.clear();

    const grouped = new Map<string, { uri: vscode.Uri; diagnostics: vscode.Diagnostic[] }>();
    for (const finding of this.findingsStore.all()) {
      const key = finding.uri.toString();
      const entry = grouped.get(key) ?? { uri: finding.uri, diagnostics: [] };
      entry.diagnostics.push(this.toDiagnostic(finding));
      grouped.set(key, entry);
    }

    for (const entry of grouped.values()) {
      this.collection.set(entry.uri, entry.diagnostics);
    }
  }

  private toDiagnostic(finding: Finding): vscode.Diagnostic {
    const startLine = Math.max(finding.line - 1, 0);
    const endLine = Math.max((finding.endLine ?? finding.line) - 1, startLine);
    const diagnostic = new vscode.Diagnostic(
      new vscode.Range(startLine, 0, endLine, Number.MAX_SAFE_INTEGER),
      finding.message,
      toDiagnosticSeverity(finding.severity)
    );
    diagnostic.source = 'Abapology';
    diagnostic.code = finding.ruleId;
    return diagnostic;
  }
}

function toDiagnosticSeverity(severity: FindingSeverity): vscode.DiagnosticSeverity {
  switch (severity) {
    case 'critical':
    case 'high':
      return vscode.DiagnosticSeverity.Error;
    case 'medium':
      return vscode.DiagnosticSeverity.Warning;
    case 'low':
      return vscode.DiagnosticSeverity.Information;
    case 'info':
      return vscode.DiagnosticSeverity.Hint;
  }
}
