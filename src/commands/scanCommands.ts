import * as vscode from 'vscode';

import type { FindingsStore } from '../findings/findingsStore';
import { LlmClient } from '../llm/llmClient';
import { LlmEnricher } from '../llm/llmEnricher';
import { REVIEW_PROFILES, type ReviewProfileId } from '../llm/reviewProfiles';
import type { ScanOrchestrator } from '../scan/scanOrchestrator';
import type { ConfigService } from '../services/configService';
import type { ExplanationHoverProvider } from '../ui/explanationHoverProvider';
import type { FindingsPanel } from '../ui/findingsPanel';
import type { Logger } from '../util/logger';

interface RegisterScanCommandsOptions {
  readonly logger: Logger;
  readonly findingsStore: FindingsStore;
  readonly findingsPanel: FindingsPanel;
  readonly scanOrchestrator: ScanOrchestrator;
  readonly configService: ConfigService;
  readonly explanationHoverProvider: ExplanationHoverProvider;
}

export function registerScanCommands(options: RegisterScanCommandsOptions): vscode.Disposable[] {
  const enricher = new LlmEnricher({
    onEvent: (event, data) => options.logger.info(`llm.${event}`, data)
  });
  const llmClient = new LlmClient();

  return [
    vscode.commands.registerCommand('abapology.scanActiveEditor', () => scanActiveEditor(options)),
    vscode.commands.registerCommand('abapology.scanResource', (resource?: vscode.Uri, uris?: vscode.Uri[]) => scanResource(options, resource, uris)),
    vscode.commands.registerCommand('abapology.openFindingsPanel', () => options.findingsPanel.show()),
    vscode.commands.registerCommand('abapology.explainFinding', async (findingId?: string) => {
      await explainFinding(options, enricher, findingId);
    }),
    vscode.commands.registerCommand('abapology.pickLanguageModel', async () => {
      await pickLanguageModel(options, llmClient);
    })
  ];
}

async function pickLanguageModel(options: RegisterScanCommandsOptions, client: LlmClient): Promise<void> {
  let models;
  try {
    models = await client.listModels();
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    await vscode.window.showErrorMessage(`Could not list language models: ${message}`);
    return;
  }

  if (models.length === 0) {
    await vscode.window.showWarningMessage('No language models are available. Install and sign in to GitHub Copilot or another LLM extension.');
    return;
  }

  const items: vscode.QuickPickItem[] = [
    { label: '$(circle-slash) Default Copilot', description: 'Use the first available Copilot model', detail: '' },
    ...models.map((model) => ({
      label: `${model.name}`,
      description: `${model.vendor} · ${model.family}`,
      detail: model.id
    }))
  ];

  const picked = await vscode.window.showQuickPick(items, {
    placeHolder: 'Select a language model for Abapology',
    matchOnDescription: true,
    matchOnDetail: true
  });

  if (!picked) {
    return;
  }

  const newValue = picked.label === '$(circle-slash) Default Copilot' ? '' : picked.detail ?? '';
  await vscode.workspace.getConfiguration('abapology').update('model', newValue, vscode.ConfigurationTarget.Global);
  options.logger.info('llm.model.picked', { id: newValue || 'default' });
  await vscode.window.showInformationMessage(`Abapology model set to: ${newValue || 'default Copilot'}`);
}

async function explainFinding(
  options: RegisterScanCommandsOptions,
  enricher: LlmEnricher,
  findingId: string | undefined
): Promise<void> {
  if (!findingId) {
    await vscode.window.showWarningMessage('No finding selected to explain.');
    return;
  }

  const finding = options.findingsStore.all().find((item) => item.id === findingId);
  if (!finding) {
    await vscode.window.showWarningMessage('Finding is no longer available.');
    return;
  }

  const consent = await vscode.window.showWarningMessage(
    'Explaining a finding sends the relevant ABAP code to Copilot via the VS Code Language Model API. Continue?',
    { modal: true },
    'Continue',
    'Cancel'
  );
  if (consent !== 'Continue') {
    return;
  }

  const config = options.configService.get();

  await vscode.window.withProgress(
    {
      location: vscode.ProgressLocation.Notification,
      title: `Abapology: explaining ${finding.ruleId}...`,
      cancellable: true
    },
    async (_progress, token) => {
      try {
        const document = await vscode.workspace.openTextDocument(finding.uri);
        const explanation = await enricher.explain(finding, document.getText(), config.model, config.llmTimeoutSeconds, token);
        if (token.isCancellationRequested) {
          return;
        }

        options.explanationHoverProvider.set(finding.uri, finding.line, finding.ruleId, finding.title, explanation);

        const editor = await vscode.window.showTextDocument(document, vscode.ViewColumn.One);
        const position = new vscode.Position(Math.max(finding.line - 1, 0), 0);
        editor.selection = new vscode.Selection(position, position);
        editor.revealRange(new vscode.Range(position, position), vscode.TextEditorRevealType.InCenter);
        await vscode.commands.executeCommand('editor.action.showHover');
      } catch (error: unknown) {
        options.logger.warn('finding.explain.failed', { findingId });
        const message = error instanceof Error ? error.message : 'Unknown error.';
        await vscode.window.showErrorMessage(`Abapology could not explain the finding: ${message}`);
      }
    }
  );
}

async function scanActiveEditor(options: RegisterScanCommandsOptions): Promise<void> {
  const editor = vscode.window.activeTextEditor;
  if (!editor) {
    await vscode.window.showWarningMessage('No active editor to scan.');
    return;
  }

  if (editor.document.languageId !== 'abap') {
    await vscode.window.showWarningMessage('Abapology only scans ABAP files.');
    return;
  }

  const profile = await resolveReviewProfile(options);
  if (profile === undefined) {
    return;
  }

  options.logger.info('scan.activeEditor.requested', { uri: editor.document.uri.toString(), profile });
  options.findingsStore.clear(editor.document.uri);
  await options.scanOrchestrator.scan(editor.document.uri, profile);
  options.findingsPanel.show();
}

async function scanResource(
  options: RegisterScanCommandsOptions,
  resource?: vscode.Uri,
  uris?: vscode.Uri[]
): Promise<void> {
  const targets = (uris && uris.length > 0)
    ? uris
    : (resource ? [resource] : (vscode.window.activeTextEditor ? [vscode.window.activeTextEditor.document.uri] : []));

  if (targets.length === 0) {
    await vscode.window.showWarningMessage('No ABAP file or folder selected to scan.');
    return;
  }

  const profile = await resolveReviewProfile(options);
  if (profile === undefined) {
    return;
  }

  options.logger.info('scan.resource.requested', {
    count: targets.length,
    profile,
    first: targets[0]?.toString()
  });
  await options.scanOrchestrator.scan(targets, profile);
  options.findingsPanel.show();
}

async function resolveReviewProfile(options: RegisterScanCommandsOptions): Promise<ReviewProfileId | undefined> {
  const config = options.configService.get();
  if (config.reviewProfile !== 'ask') {
    return config.reviewProfile;
  }

  const items: vscode.QuickPickItem[] = REVIEW_PROFILES.map((profile) => ({
    label: profile.title,
    description: profile.id,
    detail: profile.description
  }));

  const picked = await vscode.window.showQuickPick(items, {
    placeHolder: 'Select an Abapology review profile',
    matchOnDescription: true,
    matchOnDetail: true
  });
  if (!picked) {
    return undefined;
  }
  const match = REVIEW_PROFILES.find((p) => p.title === picked.label);
  return match?.id ?? 'full';
}
