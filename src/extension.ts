import * as vscode from 'vscode';

import { registerScanCommands } from './commands/scanCommands';
import { DiagnosticsPublisher } from './findings/diagnosticsPublisher';
import { FindingsStore } from './findings/findingsStore';
import { ScanOrchestrator } from './scan/scanOrchestrator';
import { ConfigService } from './services/configService';
import { ExplanationHoverProvider } from './ui/explanationHoverProvider';
import { FindingsPanel } from './ui/findingsPanel';
import { StatusBar } from './ui/statusBar';
import { Logger } from './util/logger';

export function activate(context: vscode.ExtensionContext): void {
  const logger = new Logger(vscode.window.createOutputChannel('Abapology'));
  const configService = new ConfigService();
  const findingsStore = new FindingsStore();
  const diagnosticsPublisher = new DiagnosticsPublisher(findingsStore);
  const findingsPanel = new FindingsPanel(context.extensionUri, findingsStore);
  const statusBar = new StatusBar(findingsStore);
  const scanOrchestrator = new ScanOrchestrator({ configService, findingsStore, logger });
  const explanationHoverProvider = new ExplanationHoverProvider();

  context.subscriptions.push(
    logger,
    configService,
    findingsStore,
    diagnosticsPublisher,
    findingsPanel,
    statusBar,
    vscode.languages.registerHoverProvider({ language: 'abap' }, explanationHoverProvider),
    ...registerScanCommands({ logger, findingsStore, findingsPanel, scanOrchestrator, configService, explanationHoverProvider })
  );

  logger.info('extension.activate', { mode: context.extensionMode });
}

export function deactivate(): void {
  // Disposables registered in subscriptions are cleaned up by VS Code.
}
