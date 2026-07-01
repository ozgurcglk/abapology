# Abapology

**Abapology** helps ABAP developers find security issues, risky patterns, and code-review findings directly in VS Code.

It includes built-in ABAP security rules and can optionally use the VS Code Language Model API / GitHub Copilot to provide deeper explanations and additional review findings.

## Features

- Scan ABAP files and folders from VS Code.
- Detect common ABAP security risks with built-in rules.
- Show findings in the Problems panel.
- Open a dedicated Abapology findings panel.
- Optionally enrich findings with Copilot explanations.
- Optionally run extra LLM-based reviews for security, logic, ABAP best practices, style, and maintainability.
- Review multiple selected files together for better OOP-aware analysis.
- Use cross-file context to reduce false positives, such as missing authorization checks when the check exists in a caller or wrapper.

## Why Abapology?

ABAP projects often span many related files: classes, interfaces, includes, function groups, and reports. Reviewing only one file at a time can miss important context.

Abapology can review selected files or folders together so findings are based on the broader ABAP program structure.

## Commands

Open the Command Palette and run:

- `Abapology: Scan Active ABAP File`
- `Abapology: Scan with Abapology`
- `Abapology: Open Findings Panel`
- `Abapology: Pick Language Model`

You can also right-click an ABAP file or folder in the Explorer and choose **Scan with Abapology**.

## Review Profiles

When LLM extra findings are enabled, Abapology can use review profiles:

| Profile | Purpose |
|---|---|
| `full` | Security, logic, best-practice, and style review |
| `security` | Authorization, injection, data exposure, and dangerous ABAP patterns |
| `logic` | Correctness, error handling, return-code handling, and functional bugs |
| `bestPractice` | ABAP style, maintainability, naming, and modern ABAP suggestions |
| `ask` | Ask which profile to use before each scan |

## LLM / Copilot Usage

LLM features are optional and disabled by default.

Abapology only sends ABAP code through VS Code's `vscode.lm` API when LLM enrichment is explicitly enabled by the user. Built-in rule scanning works without Copilot.

## Settings

Common settings:

```json
{
	"abapology.llmEnrichment": "off",
	"abapology.reviewProfile": "full",
	"abapology.crossFileReview": true,
	"abapology.maxFileSizeKb": 512,
	"abapology.maxContextDigestKb": 64
}
```

### `abapology.llmEnrichment`

Controls LLM usage.

Options:

- `off` — no LLM calls
- `findings-only` — enrich built-in rule findings
- `findings-and-extra` — enrich findings and ask the LLM for additional review findings

Default: `off`

### `abapology.reviewProfile`

Controls the review scope for LLM extra findings.

Options:

- `full`
- `security`
- `bestPractice`
- `logic`
- `ask`

Default: `full`

### `abapology.crossFileReview`

When enabled, multiple selected files or folders are reviewed together so cross-file context is visible.

Default: `true`

### `abapology.maxContextDigestKb`

Maximum size of the compact project context digest used during cross-file review.

Reviewed source files are not silently truncated by this budget.

Default: `64`

### `abapology.model`

Optional language model identifier. Leave empty to use the default available Copilot model.

You can also run:

```text
Abapology: Pick Language Model
```

## Security and Privacy

Abapology is designed to be secure by default.

- No telemetry.
- LLM enrichment is off by default.
- Code is only sent to an LLM when explicitly enabled.
- Webview content is escaped.
- Webviews use a restrictive Content Security Policy.
- Secret-like values are redacted before LLM prompts are built.

## Supported Files

Abapology scans common ABAP-related file extensions, including:

- `.abap`
- `.clas`
- `.intf`
- `.prog`
- `.fugr`
- `.incl`
- `.asprog`

## Basic Usage

1. Open an ABAP project in VS Code.
2. Open an ABAP file, or select files/folders in the Explorer.
3. Run **Abapology: Scan with Abapology**.
4. Review findings in the Problems panel or Abapology findings panel.
5. Optionally enable LLM enrichment for deeper explanations and extra review findings.

## Development

Install dependencies:

```sh
npm install
```

Compile:

```sh
npm run compile
```

Lint:

```sh
npm run lint
```

Package the extension:

```sh
npm run package
```

## License

MIT
