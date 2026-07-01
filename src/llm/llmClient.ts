import * as vscode from 'vscode';

export interface LlmRequest {
  readonly prompt: string;
  readonly modelId: string;
  readonly token: vscode.CancellationToken;
}

export interface AvailableModel {
  readonly id: string;
  readonly vendor: string;
  readonly family: string;
  readonly name: string;
}

export class LlmClient {
  public async listModels(): Promise<readonly AvailableModel[]> {
    const models = await vscode.lm.selectChatModels();
    return models.map((model) => ({
      id: model.id,
      vendor: model.vendor,
      family: model.family,
      name: model.name
    }));
  }

  public async send(request: LlmRequest): Promise<string> {
    const model = await this.resolveModel(request.modelId);
    const response = await model.sendRequest(
      [vscode.LanguageModelChatMessage.User(request.prompt)],
      {},
      request.token
    );

    let text = '';
    for await (const fragment of response.text) {
      text += fragment;
    }

    return text;
  }

  private async resolveModel(modelId: string): Promise<vscode.LanguageModelChat> {
    const allModels = await vscode.lm.selectChatModels();
    if (allModels.length === 0) {
      throw new Error('No language model is available. Ensure GitHub Copilot or another LLM extension is installed and signed in.');
    }

    if (modelId) {
      const match = allModels.find((candidate) => candidate.id === modelId)
        ?? allModels.find((candidate) => candidate.family === modelId)
        ?? allModels.find((candidate) => candidate.name === modelId);
      if (match) {
        return match;
      }
      throw new Error(`Configured language model "${modelId}" is not available. Run "Abapology: Pick Language Model" to choose another.`);
    }

    const copilotModel = allModels.find((candidate) => candidate.vendor === 'copilot');
    return copilotModel ?? allModels[0]!;
  }
}
