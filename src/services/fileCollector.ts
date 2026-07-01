import * as fs from 'node:fs/promises';
import * as path from 'node:path';

import ignore, { type Ignore } from 'ignore';
import * as vscode from 'vscode';

export interface CollectedFile {
  readonly uri: vscode.Uri;
  readonly content: string;
}

export interface FileCollectorOptions {
  readonly maxFileSizeKb: number;
  readonly token: vscode.CancellationToken;
}

const ignoredDirectoryNames = new Set(['.git', 'node_modules', 'dist', '.vscode-test']);
const abapExtensions = new Set(['.abap', '.asprog', '.clas', '.intf', '.prog', '.fugr', '.incl']);

export class FileCollector {
  public async collect(target: vscode.Uri, options: FileCollectorOptions): Promise<readonly CollectedFile[]> {
    const workspaceRoot = getWorkspaceRoot(target);
    if (!workspaceRoot) {
      throw new Error('Selected resource must be inside a workspace folder.');
    }

    const ignoreMatcher = await loadGitignore(workspaceRoot.uri.fsPath);

    const targetPath = safeResolveWorkspacePath(workspaceRoot.uri.fsPath, target.fsPath);
    const stat = await fs.lstat(targetPath);
    if (stat.isSymbolicLink()) {
      return [];
    }

    if (stat.isDirectory()) {
      return this.collectDirectory(workspaceRoot.uri.fsPath, targetPath, ignoreMatcher, options);
    }

    const file = await this.collectFile(workspaceRoot.uri.fsPath, targetPath, ignoreMatcher, options);
    return file ? [file] : [];
  }

  private async collectDirectory(
    workspaceRoot: string,
    directoryPath: string,
    ignoreMatcher: Ignore,
    options: FileCollectorOptions
  ): Promise<readonly CollectedFile[]> {
    const files: CollectedFile[] = [];
    const entries = await fs.readdir(directoryPath, { withFileTypes: true });

    for (const entry of entries) {
      if (options.token.isCancellationRequested) {
        break;
      }

      const entryPath = path.join(directoryPath, entry.name);
      const resolved = safeResolveWorkspacePath(workspaceRoot, entryPath);

      if (entry.isSymbolicLink()) {
        continue;
      }

      const relative = toIgnoreRelative(workspaceRoot, resolved);

      if (entry.isDirectory()) {
        if (ignoredDirectoryNames.has(entry.name)) {
          continue;
        }
        if (relative && ignoreMatcher.ignores(`${relative}/`)) {
          continue;
        }
        files.push(...(await this.collectDirectory(workspaceRoot, resolved, ignoreMatcher, options)));
        continue;
      }

      if (relative && ignoreMatcher.ignores(relative)) {
        continue;
      }

      const file = await this.collectFile(workspaceRoot, resolved, ignoreMatcher, options);
      if (file) {
        files.push(file);
      }
    }

    return files;
  }

  private async collectFile(
    workspaceRoot: string,
    filePath: string,
    ignoreMatcher: Ignore,
    options: FileCollectorOptions
  ): Promise<CollectedFile | undefined> {
    if (!isAbapFile(filePath)) {
      return undefined;
    }

    const resolved = safeResolveWorkspacePath(workspaceRoot, filePath);
    const relative = toIgnoreRelative(workspaceRoot, resolved);
    if (relative && ignoreMatcher.ignores(relative)) {
      return undefined;
    }

    const stat = await fs.lstat(resolved);
    if (!stat.isFile() || stat.isSymbolicLink()) {
      return undefined;
    }

    if (stat.size > options.maxFileSizeKb * 1024) {
      return undefined;
    }

    const content = await fs.readFile(resolved, 'utf8');
    return Object.freeze({ uri: vscode.Uri.file(resolved), content });
  }
}

function getWorkspaceRoot(uri: vscode.Uri): vscode.WorkspaceFolder | undefined {
  return vscode.workspace.getWorkspaceFolder(uri);
}

function safeResolveWorkspacePath(workspaceRoot: string, candidate: string): string {
  const root = path.resolve(workspaceRoot);
  const resolved = path.resolve(candidate);
  const relative = path.relative(root, resolved);
  if (relative.startsWith('..') || path.isAbsolute(relative)) {
    throw new Error('Path escapes the workspace root.');
  }
  return resolved;
}

function toIgnoreRelative(workspaceRoot: string, target: string): string {
  const relative = path.relative(workspaceRoot, target);
  if (!relative || relative.startsWith('..')) {
    return '';
  }
  return relative.split(path.sep).join('/');
}

async function loadGitignore(workspaceRoot: string): Promise<Ignore> {
  const matcher = ignore();
  try {
    const content = await fs.readFile(path.join(workspaceRoot, '.gitignore'), 'utf8');
    matcher.add(content);
  } catch {
    // No .gitignore present; matcher remains permissive.
  }
  return matcher;
}

function isAbapFile(filePath: string): boolean {
  return abapExtensions.has(path.extname(filePath).toLowerCase());
}
