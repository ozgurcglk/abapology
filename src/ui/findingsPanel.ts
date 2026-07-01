import * as vscode from 'vscode';
import { z } from 'zod';

import type { FindingsStore } from '../findings/findingsStore';
import { escapeHtml } from '../util/html';

const webviewMessageSchema = z.discriminatedUnion('command', [
  z.object({ command: z.literal('openFinding'), id: z.string().max(512) }).strict(),
  z.object({ command: z.literal('explainFinding'), id: z.string().max(512) }).strict()
]);

export class FindingsPanel implements vscode.Disposable {
  private panel: vscode.WebviewPanel | undefined;
  private readonly subscription: vscode.Disposable;

  public constructor(
    private readonly extensionUri: vscode.Uri,
    private readonly findingsStore: FindingsStore
  ) {
    this.subscription = this.findingsStore.onDidChange(() => this.refresh());
  }

  public show(): void {
    if (!this.panel) {
      this.panel = vscode.window.createWebviewPanel(
        'abapologyFindings',
        'Abapology Findings',
        vscode.ViewColumn.Beside,
        {
          enableScripts: true,
          localResourceRoots: [vscode.Uri.joinPath(this.extensionUri, 'media')]
        }
      );
      this.panel.onDidDispose(() => {
        this.panel = undefined;
      });
      this.panel.webview.onDidReceiveMessage((message: unknown) => {
        void this.handleMessage(message);
      });
    }

    this.panel.reveal(vscode.ViewColumn.Beside);
    this.refresh();
  }

  public dispose(): void {
    this.subscription.dispose();
    this.panel?.dispose();
  }

  private refresh(): void {
    if (!this.panel) {
      return;
    }

    const findings = this.findingsStore.all();
    const nonce = createNonce();
    const counts = countSeverities(findings);
    const rows = findings
      .map((finding) => `<li class="finding finding-${escapeHtml(finding.severity)}">
        <button type="button" class="finding-open" data-finding-id="${escapeHtml(finding.id)}">
          <div><strong>${escapeHtml(finding.severity.toUpperCase())}</strong> ${escapeHtml(finding.ruleId)} — ${escapeHtml(finding.title)}</div>
          <p>${escapeHtml(finding.message)}</p>
          <em>${escapeHtml(finding.uri.fsPath)}:${finding.line}</em>
        </button>
        <button type="button" class="finding-explain" data-finding-id="${escapeHtml(finding.id)}">Explain with Copilot</button>
      </li>`)
      .join('');

    this.panel.webview.html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'nonce-${nonce}';">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Abapology Findings</title>
  <style>
    body { color: var(--vscode-foreground); background: var(--vscode-editor-background); font-family: var(--vscode-font-family); padding: 1rem; }
    h1 { font-size: 1.3rem; }
    .summary { display: flex; gap: 0.5rem; flex-wrap: wrap; margin: 1rem 0; }
    .badge { border: 1px solid var(--vscode-panel-border); border-radius: 999px; padding: 0.25rem 0.6rem; }
    ul { padding-left: 0; list-style: none; }
    li { margin: 0.75rem 0; padding: 0.75rem; border: 1px solid var(--vscode-panel-border); border-left-width: 0.35rem; }
    button { all: unset; cursor: pointer; }
    button:focus { outline: 1px solid var(--vscode-focusBorder); }
    .finding-open { display: block; width: 100%; }
    .finding-explain { display: inline-block; margin-top: 0.5rem; padding: 0.2rem 0.6rem; border: 1px solid var(--vscode-panel-border); border-radius: 4px; }
    .finding-critical, .finding-high { border-left-color: var(--vscode-errorForeground); }
    .finding-medium { border-left-color: var(--vscode-editorWarning-foreground); }
    .finding-low, .finding-info { border-left-color: var(--vscode-editorInfo-foreground); }
    p { margin: 0.35rem 0; }
    em { color: var(--vscode-descriptionForeground); }
  </style>
</head>
<body>
  <h1>Abapology Findings</h1>
  <section class="summary" aria-label="Severity summary">
    <span class="badge">Critical: ${counts.critical}</span>
    <span class="badge">High: ${counts.high}</span>
    <span class="badge">Medium: ${counts.medium}</span>
    <span class="badge">Low: ${counts.low}</span>
    <span class="badge">Info: ${counts.info}</span>
  </section>
  <p>${findings.length} finding(s)</p>
  <ul>${rows}</ul>
  <script nonce="${nonce}">
    const vscode = acquireVsCodeApi();
    document.querySelectorAll('button.finding-open').forEach((button) => {
      button.addEventListener('click', () => {
        vscode.postMessage({ command: 'openFinding', id: button.getAttribute('data-finding-id') });
      });
    });
    document.querySelectorAll('button.finding-explain').forEach((button) => {
      button.addEventListener('click', (event) => {
        event.stopPropagation();
        vscode.postMessage({ command: 'explainFinding', id: button.getAttribute('data-finding-id') });
      });
    });
  </script>
</body>
</html>`;
  }

  private async handleMessage(message: unknown): Promise<void> {
    const parsed = webviewMessageSchema.safeParse(message);
    if (!parsed.success) {
      return;
    }

    if (parsed.data.command === 'explainFinding') {
      await vscode.commands.executeCommand('abapology.explainFinding', parsed.data.id);
      return;
    }

    const finding = this.findingsStore.all().find((item) => item.id === parsed.data.id);
    if (!finding) {
      return;
    }

    const document = await vscode.workspace.openTextDocument(finding.uri);
    const editor = await vscode.window.showTextDocument(document, vscode.ViewColumn.One);
    const position = new vscode.Position(Math.max(finding.line - 1, 0), 0);
    editor.selection = new vscode.Selection(position, position);
    editor.revealRange(new vscode.Range(position, position), vscode.TextEditorRevealType.InCenter);
  }
}

function countSeverities(findings: readonly { readonly severity: string }[]): Record<'critical' | 'high' | 'medium' | 'low' | 'info', number> {
  return findings.reduce(
    (counts, finding) => {
      if (finding.severity === 'critical' || finding.severity === 'high' || finding.severity === 'medium' || finding.severity === 'low' || finding.severity === 'info') {
        counts[finding.severity] += 1;
      }
      return counts;
    },
    { critical: 0, high: 0, medium: 0, low: 0, info: 0 }
  );
}

function createNonce(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let nonce = '';
  for (let i = 0; i < 32; i += 1) {
    nonce += chars[Math.floor(Math.random() * chars.length)];
  }
  return nonce;
}
