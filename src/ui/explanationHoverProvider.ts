import * as vscode from 'vscode';

/**
 * Holds LLM explanations keyed by document + line so they can be surfaced as an
 * in-editor hover pop-up (rendered markdown) instead of a plain output channel.
 */
export class ExplanationHoverProvider implements vscode.HoverProvider {
  private readonly explanations = new Map<string, vscode.MarkdownString>();

  public set(uri: vscode.Uri, line: number, ruleId: string, title: string, explanation: string): void {
    const zeroBasedLine = Math.max(line - 1, 0);
    const markdown = new vscode.MarkdownString();
    markdown.isTrusted = false;
    markdown.appendMarkdown(`**${ruleId} — ${title}**\n\n${explanation}`);
    this.explanations.set(this.key(uri, zeroBasedLine), markdown);
  }

  public provideHover(document: vscode.TextDocument, position: vscode.Position): vscode.ProviderResult<vscode.Hover> {
    const markdown = this.explanations.get(this.key(document.uri, position.line));
    if (!markdown) {
      return undefined;
    }
    return new vscode.Hover(markdown, document.lineAt(position.line).range);
  }

  private key(uri: vscode.Uri, zeroBasedLine: number): string {
    return `${uri.toString()}#${zeroBasedLine}`;
  }
}
