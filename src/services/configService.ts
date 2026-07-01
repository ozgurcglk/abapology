import * as vscode from 'vscode';

import { isReviewProfileId, type ReviewProfileId } from '../llm/reviewProfiles';

export type LlmEnrichmentMode = 'off' | 'findings-only' | 'findings-and-extra';
export type ReviewProfileSetting = ReviewProfileId | 'ask';

export interface AbapologyConfig {
  readonly model: string;
  readonly enabledRules: readonly string[];
  readonly llmEnrichment: LlmEnrichmentMode;
  readonly maxFileSizeKb: number;
  readonly llmTimeoutSeconds: number;
  readonly llmExtraTimeoutSeconds: number;
  readonly reviewProfile: ReviewProfileSetting;
  readonly maxContextDigestKb: number;
  readonly crossFileReview: boolean;
}

const validEnrichmentModes = new Set<LlmEnrichmentMode>(['off', 'findings-only', 'findings-and-extra']);

export class ConfigService implements vscode.Disposable {
  private readonly changeEmitter = new vscode.EventEmitter<AbapologyConfig>();
  private readonly subscription: vscode.Disposable;

  public readonly onDidChange = this.changeEmitter.event;

  public constructor() {
    this.subscription = vscode.workspace.onDidChangeConfiguration((event) => {
      if (event.affectsConfiguration('abapology')) {
        this.changeEmitter.fire(this.get());
      }
    });
  }

  public get(): AbapologyConfig {
    const config = vscode.workspace.getConfiguration('abapology');
    const model = config.get<string>('model', '').trim();
    const enabledRules = config.get<readonly string[]>('enabledRules', []);
    const rawMode = config.get<string>('llmEnrichment', 'off');
    const maxFileSizeKb = config.get<number>('maxFileSizeKb', 512);
    const llmTimeoutSeconds = config.get<number>('llmTimeoutSeconds', 60);
    const llmExtraTimeoutSeconds = config.get<number>('llmExtraTimeoutSeconds', 180);
    const rawProfile = config.get<string>('reviewProfile', 'full');
    const maxContextDigestKb = config.get<number>('maxContextDigestKb', 64);
    const crossFileReview = config.get<boolean>('crossFileReview', true);

    return Object.freeze({
      model,
      enabledRules: Object.freeze([...enabledRules]),
      llmEnrichment: isLlmEnrichmentMode(rawMode) ? rawMode : 'off',
      maxFileSizeKb: clampNumber(maxFileSizeKb, 1, 4096),
      llmTimeoutSeconds: clampNumber(llmTimeoutSeconds, 5, 600),
      llmExtraTimeoutSeconds: clampNumber(llmExtraTimeoutSeconds, 10, 900),
      reviewProfile: isReviewProfileSetting(rawProfile) ? rawProfile : 'full',
      maxContextDigestKb: clampNumber(maxContextDigestKb, 1, 1024),
      crossFileReview
    });
  }

  public dispose(): void {
    this.subscription.dispose();
    this.changeEmitter.dispose();
  }
}

function isLlmEnrichmentMode(value: string): value is LlmEnrichmentMode {
  return validEnrichmentModes.has(value as LlmEnrichmentMode);
}

function isReviewProfileSetting(value: string): value is ReviewProfileSetting {
  return value === 'ask' || isReviewProfileId(value);
}

function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) {
    return min;
  }
  return Math.min(Math.max(value, min), max);
}
