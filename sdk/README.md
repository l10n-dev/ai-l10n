# ai-l10n-sdk

[![npm version](https://img.shields.io/npm/v/ai-l10n-sdk.svg)](https://www.npmjs.com/package/ai-l10n-sdk)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)

This is the core SDK package for ai-l10n, providing programmatic access to AI translation capabilities. Use this package when you want to integrate localization functionality into your applications without the CLI tool.

Supports JSON, JSONC, Flutter ARB, Shopify theme files, YAML, PO (gettext), XLIFF, and all other text-based localization formats. The file format is derived from the extension and passed to the API. See the [full supported formats list](https://l10n.dev/ws/translate-i18n-files#supported-formats).

Powered by [l10n](https://l10n.dev).dev

## Installation

```bash
npm install ai-l10n-sdk
```

## Module Formats

The package ships both an ESM and a CommonJS build. The right one is selected
automatically — bundlers and native ESM get the ESM build, `require()` gets the
CommonJS build. Type definitions are provided for both.

```typescript
// ESM / TypeScript
import { AiTranslator } from 'ai-l10n-sdk';
```

```javascript
// CommonJS
const { AiTranslator } = require('ai-l10n-sdk');
```

> **Node.js only.** This SDK reads and writes localization files and stores API
> keys on disk, so it depends on `fs`, `path` and `os` and cannot run in a browser.
> If you need a browser or edge-compatible client, use
> [ai-l10n-core](https://www.npmjs.com/package/ai-l10n-core) directly — it has no
> runtime dependencies and no Node.js built-ins.

## Related Packages

- [ai-l10n-core](https://www.npmjs.com/package/ai-l10n-core) — Core translation API client, logger interface, and shared types
- [ai-l10n](https://www.npmjs.com/package/ai-l10n) — CLI tool built on this SDK
- [ai-l10n-mcp](https://www.npmjs.com/package/ai-l10n-mcp) — MCP server for AI agents (Claude Desktop, Cursor, Windsurf, GitHub Copilot, OpenAI Codex)

## Usage Examples

### Basic Translation

```typescript
import { AiTranslator } from 'ai-l10n-sdk';

const translator = new AiTranslator();

// Basic translation
const result = await translator.translate({
  sourceFile: './locales/en.json',
  targetLanguages: ['es', 'fr', 'de'],
});

console.log(`Translated to ${result.results.length} languages`);
console.log(`Used ${result.totalCharsUsed} characters`);
```

### Update Existing Translations

```typescript
// Only translate new/changed strings, preserve existing translations
// If targetLanguages is not provided or empty, languages will be auto-detected from project structure
await translator.translate({
  sourceFile: './locales/en.json',
  translateOnlyNewStrings: true, // Updates existing files
});
```

### Advanced Configuration

```typescript
import { AiTranslator, TranslationConfig } from 'ai-l10n-sdk';

const translator = new AiTranslator();

const config: TranslationConfig = {
  sourceFile: './locales/en.json',
  targetLanguages: ['es', 'fr', 'de', 'ja', 'zh-CN'],
  generatePluralForms: true,
  useShortening: false,
  useContractions: true,
  useLlmJudge: true, // Review translations for critical and major errors (default: true)
  translateMetadata: false, // Keeps metadata unchanged (default)
  saveFilteredStrings: true,
  translateOnlyNewStrings: false,
  instruction: "Use formal tone",
  replace: true, // Replaces existing files, overwise it adds a copy number in the end.
  verbose: true,
};

const result = await translator.translate(config);

// Check results
for (const translation of result.results) {
  if (translation.success) {
    console.log(`✅ ${translation.language}: ${translation.outputPath}`);
  } else {
    console.log(`❌ ${translation.language}: ${translation.error}`);
  }
}
```

### Flutter ARB Files

Full support for ARB (Application Resource Bundle) files used in Flutter applications:

```typescript
const result = await translator.translate({
  sourceFile: './lib/l10n/app_en_US.arb',
  targetLanguages: ['es_ES', 'fr_FR', 'de']
});
```

**ARB Features:**
- **Automatic Metadata Updates**: The API automatically updates `@@locale` to the target language code and `@@last_modified` to the current UTC timestamp
- **Metadata Translation Control**: Use `translateMetadata: true` to translate description metadata entries (e.g., `@key` descriptions). By default (`false`), metadata remains in the source language
- **Custom Prefixes**: Supports custom file naming patterns (e.g., `app_en_US.arb`, `my_app_fr.arb`)

### JSONC Files

Full support for JSONC (JSON with Comments) files:

```typescript
const result = await translator.translate({
  sourceFile: './locales/en.jsonc',
  targetLanguages: ['es', 'fr', 'de']
});
```

**JSONC Features:**
- Works exactly like JSON files but with `.jsonc` extension
- Auto-detects `.jsonc` files in project structure alongside `.json` files

### Shopify Theme Localization

Full support for Shopify theme localization file patterns:

```typescript
const result = await translator.translate({
  sourceFile: './locales/en.default.schema.json',
  targetLanguages: ['es-ES', 'fr', 'de']
});
// Creates: es-ES.schema.json, fr.schema.json, de.schema.json
```

**Shopify Theme Features:**
- **Automatic Pattern Recognition**: Detects files with `.default.` in the name (e.g., `en.default.schema.json`)
- **Smart Output Naming**: Removes `.default.` from target files while preserving the `.schema.` suffix
- **Language Detection**: Auto-detects target languages from existing files (e.g., `es-ES.schema.json`, `fr.schema.json`)

### Other Text-Based Formats (YAML, PO, XLIFF, and more)

The format is derived from the file extension and sent to the API automatically:

```typescript
// YAML
const result = await translator.translate({
  sourceFile: './locales/en.yaml',
  targetLanguages: ['es', 'fr', 'de']
});

// PO (gettext)
const result = await translator.translate({
  sourceFile: './locales/en.po',
  targetLanguages: ['es', 'fr']
});

// XLIFF
const result = await translator.translate({
  sourceFile: './locales/en.xliff',
  targetLanguages: ['es', 'de']
});
```

For the full list of supported formats see the [API documentation](https://api.l10n.dev/doc/#tag/ai-translation/post/v2/translate).

### Multiple Files

```typescript
const files = ['./locales/en/common.json', './locales/en/admin.json', './locales/en/errors.json'];

for (const file of files) {
  await translator.translate({
    sourceFile: file,
    targetLanguages: ['es', 'fr', 'de'],
  });
}
```

### Glossary & Terminology

#### Generate and Save a Glossary

When `generateGlossary` is enabled, a glossary is built from the source and translated target content and saved as the active glossary for this source/target language pair. It is then used automatically on future translations.

> **Balance note:** With `translateOnlyNewStrings: true`, you pay only for the new and changed strings — not for the whole source. On the Pro plan, the glossary is still built from the whole content for more context. When disabled (default), a temporary internal glossary is generated at no extra cost only for content that exceeds the AI chunk size.

```typescript
const result = await translator.translate({
  sourceFile: './locales/en.json',
  targetLanguages: ['de', 'fr'],
  generateGlossary: true,
});
```

Manage your saved glossaries at [l10n.dev/ws/translation-glossary](https://l10n.dev/ws/translation-glossary).

#### Override the Glossary for a Single Request

Supply your own term mappings via `glossary`. Each `GlossaryEntry` maps a source term to the preferred target translation with an optional context note.

```typescript
import { AiTranslator, GlossaryEntry } from 'ai-l10n-sdk';

const glossary: GlossaryEntry[] = [
  { sourceTerm: 'Settings', targetTerm: 'Einstellungen' },
  { sourceTerm: 'bank', targetTerm: 'Bank', context: 'financial institution' },
];

const result = await translator.translate({
  sourceFile: './locales/en.json',
  targetLanguages: ['de'],
  glossary,
});
```

Pass an empty array (`glossary: []`) to disable the active glossary entirely for this request.

#### Terminology

Use `terminology` to enforce consistent term usage. Synonyms listed for each entry are replaced with the preferred `term`.

```typescript
import { AiTranslator, TerminologyEntry } from 'ai-l10n-sdk';

const terminology: TerminologyEntry[] = [
  { term: 'Settings', synonyms: ['Preferences', 'Options', 'Configuration'] },
  { term: 'Dashboard' },
];

const result = await translator.translate({
  sourceFile: './locales/en.json',
  targetLanguages: ['de', 'fr'],
  terminology,
});
```

### Linguistic Instruction

Use `instruction` to guide AI the overall style, tone, and translation behavior. Combined with AI Glossaries, they give much more control over localization quality and brand consistency.

## Core API

`ILogger`, `ConsoleLogger`, `L10nTranslationService`, and all related types are part of the core library. See [ai-l10n-core](https://www.npmjs.com/package/ai-l10n-core) for full documentation. These are also re-exported from `ai-l10n-sdk` for convenience.

## API Reference

### AiTranslator Class

#### Constructor

```typescript
import { AiTranslator, ILogger, ConsoleLogger } from 'ai-l10n-sdk';

// Default: uses ConsoleLogger
const translator = new AiTranslator();

// With a custom logger (implements ILogger)
const customLogger: ILogger = new ConsoleLogger();
const translatorWithLogger = new AiTranslator(customLogger);
```

Creates an instance of AiTranslator.

**Parameters:**
- `logger?: ILogger` — Optional custom logger. Defaults to `ConsoleLogger` if not provided.

**Implementation Details:**
- **Project Structure Detection**: When `targetLanguages` is not specified, the translator automatically detects target languages by scanning the project directory structure (e.g., `locales/en.json`, `locales/es.json` → detects `es`)
- **File Reading**: Reads i18n files from the file system using the `sourceFile` path
- **Results Saving**: Automatically saves translated files adjacent to the source file with appropriate language suffixes (e.g., `en.json` → `es.json`, `fr.json`)
- **Incremental Updates**: When `translateOnlyNewStrings: true`, reads existing target files, merges new translations, and overwrites the files

#### Methods

##### `translate(config: TranslationConfig, authOptions?: {apiKey?: string, client?: string}): Promise<TranslationSummary>`

Translates a i18n file to one or more target languages.

**Parameters:**
- `config: TranslationConfig` - Translation configuration object
- `authOptions.apiKey?: string` - Optional API key to use for this translation. If not provided, will be retrieved from environment variable or stored config.
- `authOptions.client?: string` - Identifies the client or integration making the translation request. Used for tracking and analytics as part of the Developer Affiliate Program. Max length: 20 

**Returns:** `Promise<TranslationSummary>` - Summary of translation results

### Types

#### TranslationConfig

Configuration options for translation.

```typescript
interface TranslationConfig {
  /**
   * Path to the source file to translate.
   * Supports JSON, JSONC, ARB, YAML, PO, XLIFF, and all other text-based localization formats.
   * The format is derived from the file extension. See the [full supported formats list](https://l10n.dev/ws/translate-i18n-files#supported-formats).
   */
  sourceFile: string;

  /**
   * Target language codes (e.g., ["es", "fr", "de-DE", "zh-Hans-CN"])
   * If not provided, will be auto-detected from project structure
   */
  targetLanguages?: string[];

  /**
   * Generates additional plural form strings (e.g., for i18next) with plural suffixes.
   * Do not enable for strict source-to-target mapping (default: false)
   */
  generatePluralForms?: boolean;

  /**
   * Use shortening in translations (default: false)
   */
  useShortening?: boolean;

  /**
   * Use contractions in translations (default: true)
   */
  useContractions?: boolean;

  /**
   * Review each translated string against its source and fix critical and major errors.
   * Enabled by default; adds processing time but no charge. Available on Standard and higher
   * plans, ignored on lower plans.
   */
  useLlmJudge?: boolean;

  /**
   * Translate metadata along with UI strings (default: false)
   * For example, in Flutter ARB files, metadata entries like `@key` contain descriptions
   * that can also be translated. Disabling this option ensures that metadata remains
   * unchanged in the target files.
   */
  translateMetadata?: boolean;

  /**
   * Save filtered strings to separate file (default: true)
   * Filtered strings are in i18n JSON format and contain source strings that violated
   * content policies. Review the translation for successfully translated content.
   */
  saveFilteredStrings?: boolean;

  /**
   * If true, update existing files with only new translations
   * If false, create new files with unique names (default: false)
   */
  translateOnlyNewStrings?: boolean;

  /**
   * Enable verbose logging (default: false)
   */
  verbose?: boolean;

  /**
   * BCP-47 code of the source language (e.g., "en", "en-US", "zh-Hans-CN").
   * If not specified, auto-detected from the source file path.
   */
  sourceLanguageCode?: string | null;

  /**
   * Regex used to locate the language code in file names, overriding the built-in
   * detection. Must contain a `(?<language>...)` named capture group, for example
   * `"^emails\\.(?<language>[\\w-]+)\\.json$"`.
   * The text before and after the group is used to find files of other languages and
   * to build target file names, so `emails.en.json` produces `emails.ru-RU.json`.
   * Useful when file names embed the language code in a way the built-in detection
   * does not recognize.
   */
  languageCodeRegex?: string;

  /**
   * When true, generates a glossary from source and translated target content and saves it as the
   * active glossary for this language pair for future translations.
   * With translateOnlyNewStrings, only new and changed strings are charged; on the Pro plan the
   * glossary is built from the whole content for more context.
   * When false (default), an internal glossary is generated only for large content at no extra cost.
   */
  generateGlossary?: boolean;

  /**
   * Glossary entries to apply during translation.
   * null/omitted = use active glossary, [] = disable glossary, entries = replace active for this request.
   * Manage saved glossaries at https://l10n.dev/ws/translation-glossary
   */
  glossary?: GlossaryEntry[] | null;

  /**
   * A list of terms for consistent translations. Synonyms are replaced by the preferred term.
   */
  terminology?: TerminologyEntry[] | null;

  /**
   * Linguistic instruction to apply during translation.
   * If null or not specified, the active linguistic instruction is used.
   * If an empty string is provided, linguistic instruction is disabled.
   * If a non-empty string is provided, it replaces the active linguistic instruction for this request.
   * Max length: 1000.
   **/
  instruction?: string | null;

  /**
   * If true, existing target files will be replaced. If false, new files will be created with unique names (default: false)
   */
  replace?: boolean;
}
```

#### TranslationSummary

Result of a translation operation.

```typescript
interface TranslationSummary {
  /** Whether at least one translation succeeded */
  success: boolean;
  
  /** Array of individual translation results */
  results: TranslationOutput[];
  
  /** Total characters used across all translations */
  totalCharsUsed: number;
  
  /** Remaining character balance (if available) */
  remainingBalance?: number;
}
```

#### TranslationOutput

Result of a single language translation.

```typescript
interface TranslationOutput {
  /** Whether translation succeeded */
  success: boolean;
  
  /** Target language code */
  language: string;
  
  /** Path to output file (if successful) */
  outputPath?: string;
  
  /** Characters used for this translation */
  charsUsed?: number;

  usageDetails?: {
    sourceStringsCharCount: number;
    terminologyCharCount: number;
    glossaryCharCount: number;
    instructionCharCount: number;
  };
  
  /** Error message (if failed) */
  error?: string;
}
```

#### GlossaryEntry

Maps a source term to a preferred target translation for use in `TranslationConfig.glossary`.

```typescript
interface GlossaryEntry {
  /** The term in the source language to be translated. Max length: 255. */
  sourceTerm: string;
  /** The preferred translation of the term in the target language. Max length: 255. */
  targetTerm: string;
  /**
   * Optional context to clarify the meaning when the term is ambiguous. Max length: 500.
   * Example: 'bank' could mean 'financial institution' or 'river bank'.
   */
  context?: string | null;
}
```

#### TerminologyEntry

Specifies a preferred term and disallowed synonyms for use in `TranslationConfig.terminology`.

```typescript
interface TerminologyEntry {
  /** The preferred term to use in translations. */
  term: string;
  /** Synonyms that should be replaced by `term`. */
  synonyms?: string[];
}
```

### I18nProjectManager

Utility class for managing i18n project structure detection, language code validation, and file path generation.

#### Constructor

```typescript
import { I18nProjectManager, ILogger, ConsoleLogger } from 'ai-l10n-sdk';

// Default: uses ConsoleLogger
const manager = new I18nProjectManager();

// With a custom logger
const customLogger: ILogger = new ConsoleLogger();
const managerWithLogger = new I18nProjectManager(customLogger);

// With a custom file name pattern for every call
const managerWithRegex = new I18nProjectManager(customLogger, {
  languageCodeRegex: '^emails\\.(?<language>[\\w-]+)\\.json$',
});
```

Creates an instance of I18nProjectManager.

**Parameters:**
- `logger?: ILogger` — Optional custom logger. Defaults to `ConsoleLogger` if not provided.
- `detectionOptions?: LanguageDetectionOptions` — Optional default detection options for this instance.

#### Project Structures

Detection runs in this order, and every method accepts an optional `LanguageDetectionOptions` argument that overrides the instance defaults:

| Type | Example | Target file for `ru-RU` |
|------|---------|-------------------------|
| `folder` | `locales/en/common.json` | `locales/ru-RU/common.json` |
| `file` — whole name is the code | `locales/en.json` | `locales/ru-RU.json` |
| `file` — code next to other parts | `lib/l10n/app_en.arb`, `locales/emails.en.json`, `locales/en-US.common.json`, `messages_en_US.properties` | `lib/l10n/app_ru_RU.arb`, `locales/emails.ru-RU.json`, `locales/ru-RU.common.json`, `messages_ru_RU.properties` |
| `unknown` | `locales/messages.json` | `locales/messages.ru-RU.json` |

When the file name holds more than the code, `describeProjectStructure` also returns a `fileNameMatch` describing where the code sits. Every part of such a code is validated against the ISO language, script and region code sets from `ai-l10n-core`, so file names such as `strings.min.json` or `config.dev.json` are not mistaken for localization files. Naming conventions outside that set are handled with `languageCodeRegex`:

```typescript
export interface LanguageDetectionOptions {
  /**
   * Regex used to locate the language code in file names, overriding the built-in
   * detection. Must contain a `(?<language>...)` named capture group, for example
   * `^emails\.(?<language>[\w-]+)\.json$`.
   * The text before and after the group is used to match sibling files and to build
   * target file names.
   */
  languageCodeRegex?: string | RegExp;
}
```

#### Methods

##### `extractLanguageCodeFromPath(sourceFilePath: string, options?: LanguageDetectionOptions): string | null`

Extracts the source language code from the file path using project structure detection.

**Parameters:**
- `sourceFilePath: string` - Path to the source file
- `options?: LanguageDetectionOptions` - Overrides the instance detection options

**Returns:** `string | null` — The detected language code (e.g., `"en"`, `"en-US"`) or `null` if the structure is unrecognised

**Example:**
```typescript
const manager = new I18nProjectManager();

manager.extractLanguageCodeFromPath('./locales/en.json');   // Returns: 'en'
manager.extractLanguageCodeFromPath('./locales/en/common.json'); // Returns: 'en'
manager.extractLanguageCodeFromPath('./lib/l10n/app_en_US.arb'); // Returns: 'en_US'
manager.extractLanguageCodeFromPath('./locales/emails.en.json'); // Returns: 'en'
manager.extractLanguageCodeFromPath('./strings.json');     // Returns: null
```

##### `detectLanguagesFromProject(sourceFilePath: string, options?: LanguageDetectionOptions): string[]`

Detects target language codes from the project structure by scanning directories and files.

**Parameters:**
- `sourceFilePath: string` - Absolute path to the source file
- `options?: LanguageDetectionOptions` - Overrides the instance detection options

**Returns:** `string[]` - Array of detected language codes, sorted alphabetically

**Behavior:**
- **Folder-based structure**: Scans parent directory for language-named folders (e.g., `locales/en/`, `locales/es/`)
- **File-based structure**: Scans directory for language-named files (e.g., `en.json`, `es.json`, `app_en.arb`)
- **File names holding more than the code**: Scans directory for files following the same naming pattern as the source (e.g., `emails.en.json` matches `emails.es.json` but not `common.es.json`)
- Automatically excludes the source language from results
- Handles both `.json` and `.jsonc` files when source is JSON

**Example:**
```typescript
const manager = new I18nProjectManager();
const languages = manager.detectLanguagesFromProject('./locales/en.json');
// Returns: ['es', 'fr', 'de']

// locales/emails.en.json, locales/emails.es.json, locales/emails.fr.json
manager.detectLanguagesFromProject('./locales/emails.en.json');
// Returns: ['es', 'fr']
```

##### `describeProjectStructure(sourceFilePath: string, options?: LanguageDetectionOptions)`

Describes how the localization files of a project are organized.

**Returns:** `{ type: string; basePath: string; sourceLanguage?: string; fileNameMatch?: LanguageFileNameMatch }` — the structure type (`"folder"`, `"file"` or `"unknown"`), the directory translations live in, the detected source language and, when the file name holds more than the language code, how that code is embedded in the file name.

**Example:**
```typescript
const manager = new I18nProjectManager();

manager.describeProjectStructure('./locales/emails.en.json');
// Returns: {
//   type: 'file',
//   basePath: './locales',
//   sourceLanguage: 'en',
//   fileNameMatch: { language: 'en', prefix: 'emails.', suffix: '.json' },
// }
```

##### `generateTargetFilePath(sourceFilePath: string, targetLanguage: string, options?: LanguageDetectionOptions): string`

Generates the target file path for a translated file based on the detected project structure.

**Parameters:**
- `sourceFilePath: string` - Absolute path to the source file
- `targetLanguage: string` - Target language code (e.g., `"es"`, `"fr-FR"`, `"zh-Hans-CN"`)

**Returns:** `string` - Absolute path where the translated file should be saved

**Behavior:**
- **Folder-based**: Creates `{basePath}/{language}/{filename}` (e.g., `locales/es/common.json`)
- **File-based JSON**: Creates `{basePath}/{language}{suffix}.{ext}` (e.g., `locales/es.schema.json`)
- **File-based ARB**: Creates `{basePath}/{prefix}{language}.arb` (e.g., `lib/l10n/app_es.arb`)
- **File name with other parts**: Replaces the code inside the file name, keeping everything else (e.g., `locales/emails.es.json`)
- Automatically creates target directories if they don't exist
- Handles Shopify theme patterns (`.default.schema.json` → `.schema.json`)
- Converts hyphens to underscores for ARB files and for file names whose code uses underscores

**Example:**
```typescript
const manager = new I18nProjectManager();

// Folder-based
manager.generateTargetFilePath('./locales/en/common.json', 'es');
// Returns: './locales/es/common.json'

// File-based JSON
manager.generateTargetFilePath('./locales/en.json', 'es');
// Returns: './locales/es.json'

// File-based ARB
manager.generateTargetFilePath('./lib/l10n/app_en_US.arb', 'es_ES');
// Returns: './lib/l10n/app_es_ES.arb'

// Shopify theme
manager.generateTargetFilePath('./locales/en.default.schema.json', 'es-ES');
// Returns: './locales/es-ES.schema.json'

// Language code inside the file name
manager.generateTargetFilePath('./locales/email.en.json', 'ru-RU');
// Returns: './locales/email.ru-RU.json'

manager.generateTargetFilePath('./locales/en-US.common.json', 'ja');
// Returns: './locales/ja.common.json'

manager.generateTargetFilePath('./locales/messages_en_US.properties', 'ru-RU');
// Returns: './locales/messages_ru_RU.properties'

// Custom pattern for names the built-in detection does not recognize
manager.generateTargetFilePath('./locales/strings.min.json', 'ru-RU', {
  languageCodeRegex: '^strings\\.(?<language>[\\w-]+)\\.json$',
});
// Returns: './locales/strings.ru-RU.json'
```

##### `getUniqueFilePath(filePath: string): string`

Generates a unique file path by appending a counter if the file already exists.

**Parameters:**
- `filePath: string` - Desired file path

**Returns:** `string` - Unique file path (original or with counter suffix)

**Example:**
```typescript
const manager = new I18nProjectManager();

// If 'output.json' doesn't exist
manager.getUniqueFilePath('./output.json');
// Returns: './output.json'

// If 'output.json' exists
manager.getUniqueFilePath('./output.json');
// Returns: './output (1).json'

// If 'output.json' and 'output (1).json' exist
manager.getUniqueFilePath('./output.json');
// Returns: './output (2).json'
```

### I18nProjectManager.extractLanguageCodeFromPath usage in AiTranslator

`AiTranslator` calls `extractLanguageCodeFromPath()` automatically on each translation to populate `sourceLanguageCode` in the API request. You can override this by setting `sourceLanguageCode` explicitly in `TranslationConfig`.

---

## GlossaryManager

High-level manager for translation glossaries. Wraps `L10nGlossaryService` from `ai-l10n-core` with API key management — when `apiKey` is omitted, the key is resolved from the `L10N_API_KEY` environment variable or from the key stored via `ApiKeyManager`.

All methods return `ApiResponse<T>` and never throw. Check `response.success` before accessing `response.data`.

### Constructor

```typescript
import { GlossaryManager } from 'ai-l10n-sdk';

// Default: uses ConsoleLogger
const manager = new GlossaryManager();

// With a custom logger
const manager = new GlossaryManager(customLogger);
```

### Usage Example

```typescript
import { GlossaryManager } from 'ai-l10n-sdk';

const manager = new GlossaryManager();

// Create a glossary
const created = await manager.createGlossary({
  sourceLanguageCode: 'en',
  targetLanguageCode: 'de',
  name: 'My German Glossary',
});

if (created.success) {
  const glossaryId = created.data.id;

  // Add term mappings
  await manager.addGlossaryEntry(glossaryId, {
    sourceTerm: 'settings',
    targetTerm: 'Einstellungen',
  });
  await manager.addGlossaryEntry(glossaryId, {
    sourceTerm: 'bank',
    targetTerm: 'Bank',
    context: 'financial institution',
  });

  // List entries
  const entries = await manager.listGlossaryEntries(glossaryId);
  if (entries.success) {
    console.log(entries.data.entries);
  }
}

```

### Methods

| Method | Returns | Description |
|--------|---------|-------------|
| `listGlossaries(apiKey?)` | `ApiResponse<GlossaryListResponse>` | List all glossaries |
| `createGlossary(request, apiKey?)` | `ApiResponse<GlossaryResponse>` | Create a new glossary |
| `getGlossary(glossaryId, apiKey?)` | `ApiResponse<GlossaryResponse>` | Get a glossary by ID |
| `updateGlossary(glossaryId, request, apiKey?)` | `ApiResponse<GlossaryResponse>` | Update name or active status |
| `deleteGlossary(glossaryId, apiKey?)` | `ApiResponse<undefined>` | Delete a glossary and all its entries |
| `listGlossaryEntries(glossaryId, apiKey?)` | `ApiResponse<GlossaryEntryListResponse>` | List all term mappings |
| `addGlossaryEntry(glossaryId, request, apiKey?)` | `ApiResponse<GlossaryEntryResponse>` | Add a term mapping |
| `updateGlossaryEntry(glossaryId, entryId, request, apiKey?)` | `ApiResponse<GlossaryEntryResponse>` | Replace a term mapping |
| `deleteGlossaryEntry(glossaryId, entryId, apiKey?)` | `ApiResponse<undefined>` | Remove a term mapping |

For full type definitions (`GlossaryResponse`, `GlossaryEntryResponse`, `CreateGlossaryRequest`, `UpdateGlossaryRequest`, `GlossaryEntryRequest`) see [ai-l10n-core](https://www.npmjs.com/package/ai-l10n-core). All types are also re-exported from `ai-l10n-sdk` for convenience.

## LinguisticInstructionsManager

High-level manager for linguistic instructions. Wraps `L10nInstructionService` from `ai-l10n-core` with API key management — when `apiKey` is omitted, the key is resolved from the `L10N_API_KEY` environment variable or from the key stored via `ApiKeyManager`.

All methods return `ApiResponse<T>` and never throw. Check `response.success` before accessing `response.data`.

### Constructor

```typescript
import { LinguisticInstructionsManager } from 'ai-l10n-sdk';

// Default: uses ConsoleLogger
const manager = new LinguisticInstructionsManager();

// With a custom logger
const manager = new LinguisticInstructionsManager(customLogger);
```

### Usage Example

```typescript
import { LinguisticInstructionsManager } from 'ai-l10n-sdk';

const manager = new LinguisticInstructionsManager();

// Create a linguistic instruction
const instruction = await manager.createInstruction({
  sourceLanguageCode: 'en',
  targetLanguageCode: 'de',
  text: 'Use formal tone (Sie, not du)',
});
```

### Methods

| Method | Returns | Description |
|--------|---------|-------------|
| `listInstructions(apiKey?)` | `ApiResponse<InstructionListResponse>` | List all instructions |
| `createInstruction(request, apiKey?)` | `ApiResponse<InstructionResponse>` | Create a new instruction |
| `getInstruction(instructionId, apiKey?)` | `ApiResponse<InstructionResponse>` | Get an instruction by ID |
| `updateInstruction(instructionId, request, apiKey?)` | `ApiResponse<InstructionResponse>` | Update text, name, or active status |
| `deleteInstruction(instructionId, apiKey?)` | `ApiResponse<undefined>` | Delete an instruction |

For full type definitions (`InstructionResponse`, `CreateInstructionRequest`, `UpdateInstructionRequest`) see [ai-l10n-core](https://www.npmjs.com/package/ai-l10n-core). All types are also re-exported from `ai-l10n-sdk` for convenience.

## License

MIT

## Credits

Powered by [l10n.dev](https://l10n.dev) - AI-powered localization service
