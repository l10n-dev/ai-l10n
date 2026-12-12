# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.13.0] - 2026-12-12

### Added
- Added `useLlmJudge` to SDK configuration and the CLI. The review is enabled by default;
  pass `useLlmJudge: false` or `--no-llm-judge` to disable it. It reviews translations for
  critical and major errors, adds processing time but no charge, and is available on Standard
  and higher plans.
- Updated the `ai-l10n-sdk` dependency to ^1.13.0 (which requires `ai-l10n-core` ^1.13.0).

## [1.12.2] - 2026-11-11

### Changed
- AI glossary generation (`--glossary` / `generateGlossary`) no longer charges for the whole
  source on incremental updates. With "Translate only new strings" (`--update` /
  `translateOnlyNewStrings`), you pay only for new and changed strings. On the Pro plan, the
  glossary is built from the whole content for more context.
- Updated the `--glossary` help text and the README balance notes accordingly.
- Updated SDK dependency to `ai-l10n-sdk` ^1.12.2.

## [1.12.1] - 2026-11-09

### Changed
- l10n.dev now uses monthly subscription plans instead of a monthly free allowance and
  pay-as-you-go packages. The README, Quick Start and the GitHub Action's failure hints now
  describe the 3-day free trial (10,000 characters for new users) and the monthly plans, and
  point to [l10n.dev/#pricing](https://l10n.dev/#pricing) for current prices.
- When a translation fails because there are not enough characters left, the message now
  suggests upgrading the plan or renewing early on the Billing page (unused characters carry
  over), not buying more characters.
- Updated SDK dependency to `ai-l10n-sdk` ^1.12.1.

## [1.12.0] - 2026-08-13

### Added
- Target languages are now auto-detected for source files whose name contains the language
  code next to other parts — `emails.en.json`, `emails-en.json`, `en-US.common.json`,
  `common.en-Latn-US.yml`, `messages_en_US.properties`. These layouts previously failed with
  *"No target languages found"*. Target files keep the naming pattern, so
  `ai-l10n translate locales/email.en.json -l ru-RU` writes `locales/email.ru-RU.json`
  instead of `locales/email.en.ru-RU.json`.
- `translate` accepts `--language-regex <pattern>` for naming conventions that are not
  detected automatically. The pattern must contain a `(?<language>...)` group, for example
  `--language-regex "^emails\.(?<language>[\w-]+)\.json$"`. In config files used with
  `batch` the same value is set as `"languageCodeRegex"`; see
  `examples/translate-config.json`.

## [1.11.1] - 2026-08-03

### Fixed
- `batch` passed the API key to the SDK as a bare string instead of an
  `{ apiKey, client }` options object, so `ai-l10n batch -k <key>` was silently
  ignored and the key was always taken from `L10N_API_KEY` or the stored config.
  The key given on the command line is now honoured.

### Added
- `batch` accepts `-c, --client <client>`, matching `translate`. Batch runs are now
  identified as `ai-l10n-cli` by default.

## [1.11.0] - 2026-07-31

### Changed
- Version bump to stay in sync with `ai-l10n-sdk` 1.11.0, which — together with
  `ai-l10n-core` 1.11.0 — now ships a dual ESM + CommonJS build. No CLI behaviour
  changes.

## [1.10.0] - 2026-07-11
- Added `client` option to identify integrations of the l10n.dev localization platform.

## [1.9.1] - 2026-07-06
- Updated README to refer local MCP server

## [1.9.0] - 2026-07-03

### Added
- **Glossary CLI** — New `glossary` command group to manage translation glossaries:
  - `glossary list` — list all glossaries
  - `glossary create --source <code> --target <code> [--name <name>] [--no-activate]`
  - `glossary get <id>` — show glossary details
  - `glossary update <id> [--name <name>] [--activate | --deactivate]`
  - `glossary delete <id>`
  - `glossary entries <glossaryId>` — list all term mappings
  - `glossary add-entry <glossaryId> --source <term> --target <term> [--context <ctx>]`
  - `glossary update-entry <glossaryId> <entryId> --source <term> --target <term> [--context <ctx>]`
  - `glossary delete-entry <glossaryId> <entryId>`
- **Instruction CLI** — New `instruction` command group to manage linguistic instructions:
  - `instruction list`
  - `instruction create --source <code> --target <code> --text <text> [--name <name>] [--no-activate]`
  - `instruction get <id>`
  - `instruction update <id> --text <text> [--name <name>] [--activate | --deactivate]`
  - `instruction delete <id>`
- Updated to use `ai-l10n-sdk@1.9.0` and `ai-l10n-core@1.9.0`

## [1.8.0] - 2026-07-02

### Changed
- Deleted apiKey field from `TranslationConfig` for safety propose
- Updated README
- Refactored api key management

## [1.7.1] - 2026-07-02

### Changed
- Extended information about how much glossary, content itself, terminology, and linguistic instruction contribute in debiting of character balance during translation. Added details to logs.
- Improved CLI option description.
- Updated to use `ai-l10n-sdk@1.7.1` and `ai-l10n-core@1.7.1`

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

### Changed
- Updated to use `ai-l10n-sdk@1.6.2` and `ai-l10n-core@1.6.2`

## [1.6.0] - 2026-06-02

### Added
- **AI Glossary Generation** — New `generateGlossary` option (CLI: `--glossary`, config: `generateGlossary: true`) that generates a translation glossary from source and target content and saves it as the active glossary for this language pair, improving consistency across future translations. Balance is debited for the full source content upfront — even when `translateOnlyNewStrings` is enabled. When disabled (default), an internal glossary is generated only for large content that exceeds the AI chunk size at no extra cost.
- **Manual Glossary Override** — New `glossary: GlossaryEntry[]` option in `TranslationConfig` to supply custom term mappings for a single request. Omit/`null` to use the active glossary, `[]` to disable glossary entirely, or provide entries to replace the active glossary for this request. Manage saved glossaries at [l10n.dev/ws/translation-glossary](https://l10n.dev/ws/translation-glossary).
- **Terminology Support** — New `terminology: TerminologyEntry[]` option in `TranslationConfig` to specify preferred terms and disallowed synonyms for consistent translations.
- **Source Language Detection** — `sourceLanguageCode` is now auto-detected from the project file path and sent to the API, improving auto-detection accuracy. Can be overridden via `sourceLanguageCode` in `TranslationConfig`.
- **`GlossaryEntry` and `TerminologyEntry`** types exported from both `ai-l10n-sdk` and `ai-l10n-core`.
- **`I18nProjectManager.extractLanguageCodeFromPath()`** — New public method in the SDK.

### Changed
- Updated to use `ai-l10n-sdk@1.6.0` and `ai-l10n-core@1.6.0`

## [1.5.1] - 2026-04-17

### Changed
- Updated to use `ai-l10n-core@1.5.1`
- Set default client identifier on `translate()` requests.
- Standardized the `reason` type used in API error responses to a fixed union of values.

### Fixed
- API documentation

## [1.5.0] - 2026-04-16

### Changed
- Updated to `ai-l10n-sdk@1.5.0` and `ai-l10n-core@1.5.0`
- All `L10nTranslationService` API methods (`translate`, `getBalance`, `getLanguages`, `predictLanguages`) now return structured `ApiResponse<T>` responses and never throw
- Translation errors (previously thrown or returned as `null` from the core service) are now uniformly reported as failed translation results in the summary

## [1.4.0] - 2026-04-02

### Added
- **Multi-Format Support** - All text-based localization formats are now supported (YAML, PO/gettext, XLIFF, and any other format accepted by the API). The format is derived from the file extension and sent automatically. See [supported formats](https://l10n.dev/ws/translate-i18n-files#supported-formats)
  - `I18nProjectManager.detectLanguagesFromProject()` now auto-scans paired extensions: `.yaml`/`.yml` and `.xliff`/`.xlf` (same behavior as `.json`/`.jsonc`)

### Changed
- `ai-l10n-core` is now a fully documented, independently testable package
  - Added `README.md` with full API reference for `L10nTranslationService`, `ConsoleLogger`, `ILogger`, and all types
  - Added test suite (`ConsoleLogger` + `L10nTranslationService`, 49 tests) moved from `ai-l10n-sdk`
  - Added `scripts/verify.js` and `test`/`verify` npm scripts
  - Added `CHANGELOG.md`
- `ai-l10n-sdk` README: core-library API sections moved to `ai-l10n-core` package docs
- `validateLanguageCode()` and `normalizeLanguageCode()` moved from `I18nProjectManager` to `ai-l10n-core` (`languageUtils`). Import from `ai-l10n-core` directly instead of using the manager

## [1.3.0] - 2026-02-12

### Added
- **Metadata Translation Control** - Added `translateMetadata` configuration option (default: `false`)
  - Allows control over whether metadata is translated along with UI strings
  - For example, in Flutter ARB files, metadata entries like `@key` contain descriptions that can optionally be translated
  - When disabled (default), metadata remains unchanged in target files, ensuring consistency
  - Available in CLI via `--translate-metadata` flag and programmatic API via `translateMetadata` config option

## [1.2.0] - 2026-02-04

### Added
- **JSONC Support** - Added support for `.jsonc` (JSON with Comments) file extension for translation
  - Works with both CLI and programmatic API
  - Auto-detects `.jsonc` files in project structure alongside `.json` files
- **Shopify Theme Localization** - Added support for Shopify theme localization file patterns:
  - Automatically detects and handles files with `.default.` in the name (e.g., `en.default.schema.json`)
  - Removes `.default.` from target file names while preserving language code
  - Preserves `.schema.` suffix in translated files when present in source file
  - Example: `locales/en.default.schema.json` → `locales/es-ES.schema.json`, `locales/fr.schema.json`

### Changed
- Enhanced project structure detection to recognize both `.json` and `.jsonc` files
- Improved language code extraction to handle Shopify theme naming patterns

## [1.1.4] - 2025-12-16

### Fixed
- **CLI** - Fixed `--version` command to read version dynamically from package.json instead of hardcoded value
  - Previously always returned "1.0.0" regardless of actual package version
  - Now correctly returns the installed package version (e.g., "1.1.4")

## [1.1.3] - 2025-12-16

### Added
- **GitHub Action** - Composite action for automated translation in CI/CD workflows
  - Automatic translation on push/PR with customizable triggers
  - Pull request or direct commit modes
  - Configurable
  - Optional Node.js setup for workflows that already have Node installed
  - Built-in GitHub CLI for PR creation (no external dependencies)
- Example workflows for GitHub Actions integration
- Comprehensive release documentation (`RELEASE.md`)

### Fixed
- **CLI Batch Command** - Strip UTF-8 BOM from config files (fixes PowerShell `Out-File` issues)
- **CLI Batch Command** - Improved JSON parsing error messages with file preview
- **GitHub Action** - Fixed API key handling to support both input and environment variable

## [1.1.2] - 2025-12-15

### Changed
- Updated to `ai-l10n-sdk@1.1.2` with improved TypeScript type exports

### Fixed
- All SDK types now properly exported and accessible

## [1.1.1] - 2025-12-15

### Added
- **New Package: ai-l10n-sdk** - Separate SDK package for programmatic use
  - Independent npm package for use in other projects (VS Code extensions, etc.)
  - Complete TypeScript API with full type definitions
  - Custom logger support through `ILogger` interface
  - All core functionality: AiTranslator, L10nTranslationService
  - Comprehensive README with API examples
  - 139 passing tests

### Changed
- Main package now depends on `ai-l10n-sdk` for core functionality
- Simplified package structure - main package focuses on CLI tool
- README updated with SDK package reference

### Fixed
- Improved monorepo structure for better package separation

## [1.0.2] - 2025-12-08

### Fixed
- Improved error handling in `L10nTranslationService.translate()` method:
  - Now returns `null` instead of throwing error for 401 Unauthorized responses
  - Enhanced error messages with actionable links to get API keys
  - Better handling of insufficient balance scenarios
  - Fixed `insufficientBalance` finish reason to return result instead of null
- Improved logger integration with actionable error dialogs

## [1.0.1] - 2025-12-08

### Added
- Comprehensive API reference documentation in README
- Custom logger integration documentation for VS Code extensions and other environments
- Complete unit test coverage (139+ tests)
- Test suites for all major classes:
  - AiTranslator (30 tests)
  - ApiKeyManager (26 tests)
  - ConsoleLogger (23 tests)
  - I18nProjectManager (36 tests)
  - L10nTranslationService (24 tests)

### Changed
- Enhanced README with detailed API types and methods documentation
- Improved error handling examples in documentation
- Added best practices section for API usage

### Fixed
- Minor documentation improvements and clarifications

## [1.0.0] - 2025-12-07

### Added
- Initial release of ai-l10n npm package
- AI-powered translation for JSON and ARB files
- Automatic language detection from project structure
- CLI tool with `translate`, `config`, and `batch` commands
- Programmatic API for TypeScript/JavaScript
- Support for incremental updates (translate only new strings)
- Configuration options:
  - Generate plural forms
  - Use contractions
  - Use shortening
  - Save filtered strings
  - Verbose logging
- Comprehensive documentation and examples
- TypeScript type definitions
- CI/CD integration examples for GitHub Actions, GitLab CI, and Jenkins
- Multiple project structure support:
  - Folder-based (e.g., `locales/en/`, `locales/es/`)
  - File-based JSON (e.g., `en.json`, `es.json`)
  - File-based ARB (e.g., `app_en.arb`, `app_es.arb`)
- API key management (stored, environment variable, or inline)
- Usage tracking and balance reporting
- Content filtering with separate output files

### Features
- 🤖 High-quality AI translations via l10n.dev
- 📁 Smart project structure detection
- 🔄 Incremental translation updates
- 🎯 Multiple format support (JSON & Flutter ARB)
- ⚙️ Flexible configuration options
- 🌍 Multi-language batch processing
- 📊 Character usage tracking
