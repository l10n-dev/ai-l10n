# Changelog - ai-l10n-sdk

All notable changes to the SDK package will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.13.0] - 2026-12-12

### Added
- Added `useLlmJudge` to `TranslationConfig`, enabled by default, to review each translation
  with an LLM judge and fix critical and major errors. The review adds processing time but is
  not charged; it is available on Standard and higher plans and ignored on lower plans.

### Changed
- Requires `ai-l10n-core` ^1.13.0.

## [1.12.2] - 2026-11-11

### Changed
- `generateGlossary` docs: with `translateOnlyNewStrings`, only new and changed strings are
  charged, not the whole source. On the Pro plan, the glossary is built from the whole content
  for more context.
- Requires `ai-l10n-core` ^1.12.2.

## [1.12.1] - 2026-11-09

### Changed
- Translations that fail for lack of characters now report the updated `ai-l10n-core`
  message, which suggests upgrading the plan or renewing early on the Billing page instead of
  buying more characters.
- Requires `ai-l10n-core` ^1.12.1.

## [1.12.0] - 2026-08-13

### Added
- **Language codes embedded in file names are now detected.** The `"file"` structure already
  covered names holding more than the code (`app_en_US.arb`, `en.default.schema.json`); it now
  also covers `emails.en.json`, `emails-en.json`, `en-US.common.json`, `common.en-Latn-US.yml`
  and `messages_en_US.properties`. Such projects previously resolved to `"unknown"`, so no
  target languages were detected and translations failed with *"No target languages found"*.
  - `detectLanguagesFromProject` scans for files following the same naming pattern, so
    `emails.en.json` next to `emails.es.json` and `emails.fr.json` detects `es` and `fr`
    while ignoring `common.de.json`.
  - `generateTargetFilePath` replaces the code instead of appending it:
    `email.en.json` + `ru-RU` produces `email.ru-RU.json` (previously
    `email.en.ru-RU.json`), and the separator style of the source name is preserved, so
    `messages_en_US.properties` produces `messages_ru_RU.properties`.
  - Detection runs only after the existing folder-based and file-based detection fail, and
    every subtag is validated against the ISO code sets in `ai-l10n-core`, so ordinary file
    names such as `strings.min.json` or `config.dev.json` are left alone.
- **`languageCodeRegex` option** for naming conventions the built-in detection does not
  recognize. Available on `TranslationConfig`, as the new second `I18nProjectManager`
  constructor argument, and as an optional `LanguageDetectionOptions` parameter on
  `detectLanguagesFromProject`, `generateTargetFilePath` and `extractLanguageCodeFromPath`.
  The regex must contain a `(?<language>...)` named capture group; the text around the group
  is reused to find files of other languages and to build target file names.
- **`I18nProjectManager.describeProjectStructure`** returns the detected structure type,
  base path, source language and, when the file name holds more than the language code, a
  `fileNameMatch` describing where the code sits — previously this was only available through
  the private detection method.

### Changed
- When the whole file name parses as a language code only by coincidence, an embedded code
  now wins: `app-en.json` is read as `en` with the prefix `app-` (producing `app-fr.json`)
  instead of as the language `app-en` (which produced `fr.json` and dropped the prefix).
  Whole-name codes whose subtags are not in the bundled ISO sets, such as `bal-PK.json`,
  keep their previous interpretation.
- Requires `ai-l10n-core` ^1.12.0.

## [1.11.1] - 2026-08-03

### Changed
- Version bump to stay in sync with `ai-l10n` 1.11.1, which fixes the `batch`
  command's use of `AiTranslator.translate`. No SDK behaviour changes.

## [1.11.0] - 2026-07-31

### Changed
- **Dual ESM + CommonJS build.** The package now ships both an ESM build (`dist/esm`)
  and a CommonJS build (`dist/cjs`), selected automatically via the `exports` map.
  Bundlers now resolve the ESM entry instead of falling back to CommonJS interop,
  and native ESM consumers (`"type": "module"`) get real named exports.
- Added `"sideEffects": false`, enabling bundlers to tree-shake unused exports.
- Added an `exports` map with `import` / `require` / `types` conditions. `main`,
  `module` and `types` are retained for older tooling that ignores `exports`.
- Relative imports in the sources now carry explicit `.js` extensions, as required
  for ESM resolution.
- Requires `ai-l10n-core` ^1.11.0.

### Fixed
- Stale build artifacts left over from earlier layouts (`l10nApiClient.js`,
  `translationService.js`, `consoleLogger.js`, `constants.js`, `logger.js` — files
  whose sources no longer exist) are no longer published. The build now cleans
  `dist/` first.

### Notes
- No API changes. Existing `require("ai-l10n-sdk")` consumers are unaffected.
- This package remains **Node-only** — it uses `fs`, `path` and `os` for API-key
  and project-file handling, so it is not browser-compatible. The ESM build improves
  native-ESM interop and tree-shaking; it does not change the runtime requirements.
  For browser or edge use, depend on `ai-l10n-core` directly.

## [1.10.0] - 2026-07-11
- Added `authOptions` as an optional arg to the `translate` method of `AITranslator` class.
  - Add `client` to identify client's usage correctly
  - Moved `apiKey` to the `authOptions`.

### Breaking changes
 - Optional `apiKey` arg now in the `authOptions`

## [1.9.1] - 2026-07-06
- Added BalanceManager. Updated README to refer local MCP server

## [1.9.0] - 2026-07-03

### Added
- **`GlossaryManager`** — High-level manager for glossaries:
  - Wraps `L10nGlossaryService` from `ai-l10n-core`
  - Resolves API key from optional parameter, `L10N_API_KEY` env var, or stored key
  - Full CRUD for glossaries: `listGlossaries`, `createGlossary`, `getGlossary`, `updateGlossary`, `deleteGlossary`
  - Entry management: `listGlossaryEntries`, `addGlossaryEntry`, `updateGlossaryEntry`, `deleteGlossaryEntry`
- **`LinguisticInstructionsManager`** — High-level manager for linguistic instructions:
  - Wraps `L10nInstructionService` from `ai-l10n-core`
  - Resolves API key from optional parameter, `L10N_API_KEY` env var, or stored key
  - Full CRUD for instructions: `listInstructions`, `createInstruction`, `getInstruction`, `updateInstruction`, `deleteInstruction`
- Updated to use `ai-l10n-core@1.9.0`

## [1.8.0] - 2026-07-02

### Changed
- Deleted apiKey field from `TranslationConfig` for safety propose
- Updated README
- Refactored api key management

## [1.7.1] - 2026-07-02

### Added
- **Extended `TranslationOutput`** with `usageDetails` information about how much glossary, content itself, terminology, and linguistic instruction contribute in debiting of character balance during translation. Added details to logs.

## [1.7.0] - 2026-06-25

### Added
- `instruction` —  Linguistic Instruction controls the overall style, tone, and translation behavior.
- `replace` —  Replace existing files with translations.

### Changed
- Updated README
- When `translateOnlyNewStrings` is true, the fileName is used as a scope to determine which strings are considered new/changed. It allows for more granular control over which strings are translated. 

## [1.6.3] - 2026-06-15

### Changed
- Updated README

## [1.6.2] - 2026-06-02

### Fixed
- Pass `targetStrings` to generate glossary with AI properly based on existing translations when `generateGlossary` is true.
- `AiTranslator.translate()` now reads targie file if `generateGlossary` is true.

## [1.6.0] - 2026-06-02

### Added
- **`I18nProjectManager.extractLanguageCodeFromPath(sourceFilePath)`** — New public method that returns the detected source language code from the file path (e.g., `"en"` for `locales/en.json`) or `null` if the structure is unrecognised. Used internally by `AiTranslator` to auto-populate `sourceLanguageCode` on translation requests.
- **Extended `TranslationConfig`** with four new optional fields:
  - `sourceLanguageCode?: string | null` — BCP-47 source language; auto-detected from the file path when not provided
  - `generateGlossary?: boolean` — generates and saves a glossary for this language pair for future translations (default: `false`)
  - `glossary?: GlossaryEntry[] | null` — override the active glossary: omit/`null` = use active, `[]` = disable, entries = replace for this request
  - `terminology?: TerminologyEntry[]` — terms for consistent translation with disallowed synonyms
- **`GlossaryEntry` and `TerminologyEntry`** re-exported from `ai-l10n-core` for convenience

### Changed
- Updated to use `ai-l10n-core@1.6.0`
- `AiTranslator.translate()` now auto-detects the source language code from the project structure and passes it to the API as `sourceLanguageCode`

## [1.5.1] - 2026-04-17

### Changed
- Updated to use `ai-l10n-core@1.5.1`
- Set default client identifier on `translate()` requests.
- Standardized the `reason` type used in API error responses to a fixed union of values.

### Fixed
- API documentation

## [1.5.0] - 2026-04-16

### Changed
- Updated to use `ai-l10n-core@1.5.0` — all API methods now return `ApiResponse<T>` and never throw
- `TranslationOutput.remainingBalance` is now sourced from `TranslationResponse.currentBalance` (unchanged behavior for consumers)
- Error results from `translate()` (previously thrown or null-returned) are now uniformly surfaced as failed `TranslationOutput` entries with the error `message` from `TranslationResponse`

## [1.4.0] - 2026-04-02

### Added
- **Multi-Format Support** - Translation now works with all text-based localization formats (YAML, PO/gettext, XLIFF, and any format accepted by the API). The `format` field is derived from the source file extension and sent in the request body. See [supported formats](https://l10n.dev/ws/translate-i18n-files#supported-formats)
  - `I18nProjectManager.detectLanguagesFromProject()` now scans paired extensions: `.yaml`/`.yml` and `.xliff`/`.xlf` (same as `.json`/`.jsonc`)
  - `TranslationRequest` has a new optional `format?: string` field

### Changed
- `validateLanguageCode()` and `normalizeLanguageCode()` removed from `I18nProjectManager` — use these functions directly from `ai-l10n-core` instead
- Moved `ConsoleLogger` and `L10nTranslationService` tests to `ai-l10n-core` package
- Removed core-library API sections from README (`ILogger`, `ConsoleLogger`, `L10nTranslationService` and related types); now documented in [ai-l10n-core](https://www.npmjs.com/package/ai-l10n-core)

### Migration
```typescript
// Before
manager.validateLanguageCode(code);
manager.normalizeLanguageCode(code);
manager.extractLanguageCode(fileName);

// After
import { validateLanguageCode, normalizeLanguageCode, extractLanguageCode } from 'ai-l10n-core';
validateLanguageCode(code);
normalizeLanguageCode(code);
extractLanguageCode(fileName);
```

## [1.3.0] - 2026-02-12

### Added
- **Metadata Translation Control** - Added `translateMetadata` configuration option (default: `false`)
  - New optional parameter in `TranslationConfig` interface
  - New optional parameter in `TranslationRequest` interface
  - Allows control over whether metadata is translated along with UI strings
  - For example, in Flutter ARB files, metadata entries like `@key` contain descriptions that can optionally be translated
  - When disabled (default), metadata remains unchanged in target files

## [1.2.0] - 2026-02-04

### Added
- **JSONC Support** - Added support for `.jsonc` (JSON with Comments) file extension alongside `.json` files
- **Shopify Theme Localization** - Added support for Shopify theme localization file patterns:
  - Automatically detects and handles files with `.default.` in the name (e.g., `en.default.schema.json`)
  - Removes `.default.` from target file names while preserving language code
  - Preserves `.schema.` suffix in translated files when present in source file
  - Example: `en.default.schema.json` → `es-ES.schema.json`, `fr.schema.json`

### Changed
- Enhanced `I18nProjectManager.detectLanguagesFromProject()` to scan for both `.json` and `.jsonc` files
- Updated `I18nProjectManager.extractLanguageCodeFromFileName()` to handle Shopify theme naming patterns
- Improved `I18nProjectManager.generateTargetFilePath()` to preserve `.schema` suffix in output files

## [1.1.4] - 2025-12-16

### Changed
- Version bumped to match main package (no functional changes to SDK)

## [1.1.3] - 2025-12-16

### Changed
- Version bumped to match main package (no functional changes to SDK)

## [1.1.2] - 2025-12-15

### Fixed
- **Type Exports** - Added missing type exports for better TypeScript support:
  - `I18nProjectManager` class and related types
  - `TranslationRequest`, `TranslationResult`, `FileSchema`, `FinishReason` from translation service
  - `URLS` constants
  - All types now properly accessible when importing from the package

## [1.1.1] - 2025-12-15

### Added
- **Initial Release** - Independent SDK package extracted from ai-l10n
- Core translation functionality:
  - `AiTranslator` class with full translation API
  - `L10nTranslationService` for direct API access
  - `ApiKeyManager` for secure API key storage
  - `I18nProjectManager` for project structure detection
  - `ILogger` interface for custom logging
  - `ConsoleLogger` implementation
- Complete TypeScript support with type definitions
- Comprehensive test suite (139 passing tests)
- Full documentation with API examples
- Support for JSON and ARB file formats
- Custom logger integration for VS Code extensions and other environments

### Features
- Translate files to 165+ languages
- Context-aware AI translations
- Incremental translation (translate only new strings)
- Type-safe JSON handling
- Automatic language detection
- Plural forms generation
- Content filtering with separate filtered strings output
- Usage tracking and balance monitoring
