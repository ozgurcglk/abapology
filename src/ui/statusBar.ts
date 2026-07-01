import * as vscode from 'vscode';

import type { FindingsStore } from '../findings/findingsStore';

export class StatusBar implements vscode.Disposable {
  private readonly item: vscode.StatusBarItem;
  private readonly subscription: vscode.Disposable;

  public constructor(private readonly findingsStore: FindingsStore) {
    this.item = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
    this.item.command = 'abapology.openFindingsPanel';
    this.subscription = this.findingsStore.onDidChange(() => this.refresh());
    this.refresh();
    this.item.show();
  }

  public dispose(): void {
    this.subscription.dispose();
    this.item.dispose();
  }

  private refresh(): void {
    const findings = this.findingsStore.all();
    const counts = findings.reduce(
      (acc, finding) => {
        if (finding.severity === 'critical') {
          acc.critical += 1;
        } else if (finding.severity === 'high') {
          acc.high += 1;
        } else if (finding.severity === 'medium') {
          acc.medium += 1;
        }
        return acc;
      },
      { critical: 0, high: 0, medium: 0 }
    );

    this.item.text = `$(shield) Abapology: ${counts.critical}C ${counts.high}H ${counts.medium}M`;
    this.item.tooltip = `${findings.length} finding(s). Click to open the findings panel.`;
  }
}
