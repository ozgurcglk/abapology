import * as vscode from 'vscode';

import type { Finding } from '../findings/types';
import type { FindingsStore } from '../findings/findingsStore';
import { LlmEnricher, type ProjectReviewFile } from '../llm/llmEnricher';
import { getReviewProfile, type ReviewProfileId } from '../llm/reviewProfiles';
import { RuleEngine } from '../rules/engine';
import { createRuleRegistry } from '../rules/registry';
import type { ConfigService } from '../services/configService';
import { FileCollector } from '../services/fileCollector';
import type { Logger } from '../util/logger';

export interface ScanOrchestratorOptions {
  readonly configService: ConfigService;
  readonly findingsStore: FindingsStore;
  readonly logger: Logger;
}

export class ScanOrchestrator {
  private readonly fileCollector = new FileCollector();
  private readonly llmEnricher: LlmEnricher;
  private readonly ruleEngine = new RuleEngine(createRuleRegistry());

  public constructor(private readonly options: ScanOrchestratorOptions) {
    this.llmEnricher = new LlmEnricher({
      onEvent: (event, data) => this.options.logger.info(`llm.${event}`, data)
    });
  }

  public async scan(
    target: vscode.Uri | readonly vscode.Uri[],
    profileOverride?: ReviewProfileId
  ): Promise<void> {
    const config = this.options.configService.get();
    const targets = normalizeTargets(target);
    if (targets.length === 0) {
      return;
    }

    await vscode.window.withProgress(
      {
        location: vscode.ProgressLocation.Notification,
        title: 'Abapology: scanning ABAP files...',
        cancellable: true
      },
      async (progress, token) => {
        progress.report({ message: 'Collecting files' });
        const useLlm = config.llmEnrichment !== 'off' && await ensureLlmConsent();
        const collected: { readonly uri: vscode.Uri; readonly content: string }[] = [];
        const seen = new Set<string>();
        for (const t of targets) {
          if (token.isCancellationRequested) {
            break;
          }
          const files = await this.fileCollector.collect(t, {
            maxFileSizeKb: config.maxFileSizeKb,
            token
          });
          for (const f of files) {
            const key = f.uri.fsPath;
            if (!seen.has(key)) {
              seen.add(key);
              collected.push(f);
            }
          }
        }

        this.options.logger.info('scan.files.collected', { count: collected.length });

        // Per-file rule + per-finding LLM enrichment (line-accurate, cheap).
        const perFile = new Map<string, Finding[]>();
        for (const file of collected) {
          if (token.isCancellationRequested) {
            this.options.logger.warn('scan.cancelled');
            break;
          }

          progress.report({ message: `Scanning ${file.uri.fsPath}` });
          const ruleFindings = this.ruleEngine.run(file.uri, file.content, config.enabledRules);
          const enriched = useLlm
            ? await this.llmEnricher.enrichFindings(ruleFindings, file.content, config, token)
            : ruleFindings;
          perFile.set(file.uri.toString(), [...enriched]);
        }

        // Cross-file LLM extra-findings pass (single call for all files).
        if (useLlm && config.llmEnrichment === 'findings-and-extra' && !token.isCancellationRequested && collected.length > 0) {
          const profile = profileOverride
            ?? (config.reviewProfile === 'ask' ? 'full' : config.reviewProfile);
          const resolved = getReviewProfile(profile);
          const projectFiles: ProjectReviewFile[] = collected.map((f) => ({
            uri: f.uri,
            sourceCode: f.content,
            lineCount: f.content.split(/\r?\n/u).length
          }));

          if (config.crossFileReview && collected.length > 1) {
            progress.report({ message: `Reviewing ${collected.length} files together (${resolved.title})` });
            const extras = await this.llmEnricher.produceProjectFindings(projectFiles, resolved.id, config, token);
            for (const extra of extras) {
              const key = extra.uri.toString();
              const bucket = perFile.get(key) ?? [];
              bucket.push(extra);
              perFile.set(key, bucket);
            }
            this.options.logger.info('scan.llm.project', { files: collected.length, count: extras.length, profile: resolved.id });
          } else {
            // Per-file legacy behavior when cross-file is off, or a single file.
            for (const file of projectFiles) {
              if (token.isCancellationRequested) {
                break;
              }
              progress.report({ message: `Asking Copilot for extra findings in ${file.uri.fsPath}` });
              const extras = await this.llmEnricher.produceProjectFindings([file], resolved.id, config, token);
              const key = file.uri.toString();
              const bucket = perFile.get(key) ?? [];
              bucket.push(...extras);
              perFile.set(key, bucket);
              this.options.logger.info('scan.llm.extra', { uri: file.uri.toString(), count: extras.length });
            }
          }
        }

        for (const [uriString, findings] of perFile) {
          this.options.findingsStore.set(vscode.Uri.parse(uriString), findings);
        }
      }
    );
  }
}

function normalizeTargets(target: vscode.Uri | readonly vscode.Uri[]): readonly vscode.Uri[] {
  if (Array.isArray(target)) {
    return target;
  }
  return [target as vscode.Uri];
}

async function ensureLlmConsent(): Promise<boolean> {
  const choice = await vscode.window.showWarningMessage(
    'Abapology LLM enrichment sends ABAP code to Copilot through VS Code Language Model API. Continue?',
    { modal: true },
    'Continue',
    'Cancel'
  );
  return choice === 'Continue';
}
