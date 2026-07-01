import type * as vscode from 'vscode';

type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export class Logger implements vscode.Disposable {
  public constructor(private readonly channel: vscode.OutputChannel) {}

  public debug(event: string, data?: Readonly<Record<string, unknown>>): void {
    this.write('debug', event, data);
  }

  public info(event: string, data?: Readonly<Record<string, unknown>>): void {
    this.write('info', event, data);
  }

  public warn(event: string, data?: Readonly<Record<string, unknown>>): void {
    this.write('warn', event, data);
  }

  public error(event: string, data?: Readonly<Record<string, unknown>>): void {
    this.write('error', event, data);
  }

  public dispose(): void {
    this.channel.dispose();
  }

  private write(level: LogLevel, event: string, data?: Readonly<Record<string, unknown>>): void {
    const payload = data ? ` ${JSON.stringify(data)}` : '';
    this.channel.appendLine(`${new Date().toISOString()} ${level.toUpperCase()} ${event}${payload}`);
  }
}
