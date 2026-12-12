# Changelog - ai-l10n-core

All notable changes to the core package will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.13.0] - 2026-12-12

### Added
- Added the optional `useLlmJudge` property to `TranslationRequest` to control LLM review
  during translation. It is enabled by default, is available on Standard and higher plans,
  and is ignored on lower plans.

## [1.12.2] - 2026-11-11

### Changed
- `generateGlossary` docs: with `translateOnlyNewStrings`, only new and changed strings are
  charged, not the whole source. On the Pro plan, the glossary is built from the whole content
  for more context.

## [1.12.1] - 2026-11-09

### Changed
- The `paymentRequired` (HTTP 402) message from `translate` now suggests upgrading the plan or
  renewing early on the Billing page (unused characters carry over), not buying more
  characters, because l10n.dev now uses monthly subscription plans.

## [1.12.0] - 2026-08-13

### Added
- **Detection of language codes embedded in file names.** New helpers find the language
  code inside names that are not language codes by themselves — `emails.en.json`,
  `emails-en.json`, `en-US.common.json`, `common.en-Latn-US.yml`,
  `messages_en_US.properties`:
  - `findLanguageCodeCandidatesInFileName(fileName)` returns ranked
    `LanguageFileNameMatch` candidates (`{ language, prefix, suffix }`, where
    `prefix + language + suffix === fileName`), so the same match can locate the code and
    build the file name for another language.
  - `buildLanguageFileNameRegex(match)` matches sibling files following the same pattern.
  - `resolveLanguageCodeRegex(pattern)` and `matchLanguageCodeInFileName(fileName, pattern)`
    apply a custom regex containing a `(?<language>...)` named capture group.
  - `formatLanguageFileNamePattern(match)` renders a match as `emails.{language}.json`.
- **Known BCP 47 subtag sets** in the new `languageCodes` module:
  `ISO_639_1_LANGUAGE_CODES`, `ISO_639_3_LANGUAGE_CODES`, `ISO_15924_SCRIPT_CODES`,
  `ISO_3166_1_REGION_CODES` with the predicates `isKnownLanguageSubtag`,
  `isKnownScriptSubtag`, `isKnownRegionSubtag` and `isKnownLocale`.
  File name detection validates every subtag against these sets, because the structure
  alone cannot tell a language code from any other short token — without validation
  `strings.min.json`, `app-ios.json` and `config.dev.json` would look like localization
  files. The three-letter set is curated rather than exhaustive; codes outside it can be
  handled with a custom regex.
- Unit tests for the language utilities, which previously had none.

## [1.11.1] - 2026-08-03

### Changed
- Version bump to stay in sync with `ai-l10n` 1.11.1

## [1.11.0] - 2026-07-31

### Changed
- **Dual ESM + CommonJS build.** The package now ships both an ESM build (`dist/esm`)
  and a CommonJS build (`dist/cjs`), selected automatically via the `exports` map.
  Bundlers (Vite, Rollup, esbuild, webpack, Angular CLI) now resolve the ESM entry
  instead of falling back to CommonJS interop, which removes the
  `Module 'ai-l10n-core' ... is not ESM` warning and the optimization bailout it
  reports. Native ESM consumers (`"type": "module"`) get real named exports rather
  than relying on CommonJS named-export detection.
- Added `"sideEffects": false`, enabling bundlers to tree-shake unused exports.
- Added an `exports` map with `import` / `require` / `types` conditions. `main`,
  `module` and `types` are retained for older tooling that ignores `exports`.
- Relative imports in the sources now carry explicit `.js` extensions, as required
  for ESM resolution in Node and in browsers.

### Fixed
- Stale build artifacts (compiled test files under `dist/test/`) are no longer
  published — the build now cleans `dist/` first.

### Notes
- No API changes. Existing `require("ai-l10n-core")` consumers are unaffected.

## [1.10.0] - 2026-07-11
- API documentation is improved

## [1.9.1] - 2026-07-06
- Minor fix of loging for better output.

## [1.9.0] - 2026-07-03

### Added
- **`L10nGlossaryService`** — New low-level client for the l10n.dev Glossary API:
  - `listGlossaries(apiKey)` — list all glossaries for the user
  - `createGlossary(apiKey, request)` — create a new glossary for a language pair
  - `getGlossary(apiKey, glossaryId)` — get a single glossary by ID
  - `updateGlossary(apiKey, glossaryId, request)` — update name or active status
  - `deleteGlossary(apiKey, glossaryId)` — permanently delete a glossary and all its entries
  - `listGlossaryEntries(apiKey, glossaryId)` — list all term mappings
  - `addGlossaryEntry(apiKey, glossaryId, request)` — add a source → target term mapping
  - `updateGlossaryEntry(apiKey, glossaryId, entryId, request)` — replace a term mapping
  - `deleteGlossaryEntry(apiKey, glossaryId, entryId)` — remove a term mapping
- **`L10nInstructionService`** — New low-level client for the l10n.dev Linguistic Instructions API:
  - `listInstructions(apiKey)` — list all instructions
  - `createInstruction(apiKey, request)` — create a new instruction
  - `getInstruction(apiKey, instructionId)` — get a single instruction by ID
  - `updateInstruction(apiKey, instructionId, request)` — update text, name, or active status
  - `deleteInstruction(apiKey, instructionId)` — permanently delete an instruction
- **New types**: `GlossaryResponse`, `GlossaryListResponse`, `GlossaryEntryResponse`, `GlossaryEntryListResponse`, `CreateGlossaryRequest`, `UpdateGlossaryRequest`, `GlossaryEntryRequest`, `InstructionResponse`, `InstructionListResponse`, `CreateInstructionRequest`, `UpdateInstructionRequest`
- **`"notFound"` reason** added to `ApiResponse<T>` error union (non-breaking additive change)

## [1.8.0] - 2026-07-02

### Changed
- Up version to meet SDK
- Updated README
- Deleted CONFIG constants

## [1.7.1] - 2026-07-02

### Added
- **Extended `TranslationResult`** with usage `details` field that provides information about how much glossary, content itself, terminology, and linguistic instruction contribute in debiting of character balance during translation.

## [1.7.0] - 2026-06-25

### Added
- `instruction` —  Linguistic Instruction controls the overall style, tone, and translation behavior.
- `scope` —  When `translateOnlyNewStrings` is true, the scope determines which strings are considered new/changed. It allows for more granular control over which strings are translated. 

### Changed
- Updated README

## [1.6.3] - 2026-06-15

### Changed
- Updated README

## [1.6.2] - 2026-06-02

### Changed
- Up version to meet SDK

## [1.6.0] - 2026-06-02

### Added
- **`GlossaryEntry` interface** — Maps a source term to a preferred target translation with optional disambiguation context:
  - `sourceTerm: string` (required, max 255 characters)
  - `targetTerm: string` (required, max 255 characters)
  - `context?: string | null` (optional, max 500 characters — clarifies meaning for ambiguous terms)
- **`TerminologyEntry` interface** — Specifies a preferred term and disallowed synonyms for consistent translations:
  - `term: string` (required)
  - `synonyms?: string[]` — synonyms that should be replaced by `term`
- **Extended `TranslationRequest`** with four new optional fields:
  - `sourceLanguageCode?: string | null` — BCP-47 source language code; auto-detected from `sourceStrings` when not provided
  - `generateGlossary?: boolean` — when `true`, generates a glossary from source and target strings and saves it as the active glossary for this language pair; balance is debited for the full source content upfront
  - `glossary?: GlossaryEntry[] | null` — `null`/omitted = use active glossary, `[]` = disable glossary, entries = replace active glossary for this request
  - `terminology?: TerminologyEntry[]` — list of terms for consistent translation

## [1.5.1] - 2026-04-17

### Changed
- Set default client identifier on `translate()` requests.
- Standardized the `reason` type used in API error responses to a fixed union of values.

### Fixed
- API documentation

## [1.5.0] - 2026-04-16

### Added
- **`ApiResponse<T>` type** — Generic discriminated union used as the return type of all API methods:
  ```typescript
  type ApiResponse<T> =
    | { success: true; data: T }
    | {
        success: false;
        reason:
          | "paymentRequired"
          | "translationError"
          | "requestTooLarge"
          | "badRequest"
          | "unauthorized"
          | "forbidden"
          | "rateLimited"
          | "serverError"
          | "networkError"
          | "noApiKey";
        message: string;
      };
  ```
- **Balance API** — New `getBalance(apiKey)` method on `L10nTranslationService` retrieves the current character balance from the `GET /v2/balance` endpoint. Returns `ApiResponse<BalanceResponse>` (always resolves, never throws).
- **`BalanceResponse` type** — `{ currentBalance: number }`
- **Structured responses for all methods** — `getBalance()`, `getLanguages()`, and `predictLanguages()` now return `ApiResponse<T>` and never throw

### Changed
- **`translate()` return type changed from `TranslationResult | null` to `TranslationResponse`** (breaking change)
  - `TranslationResponse` is now `ApiResponse<TranslationResult> & { currentBalance?: number }`
  - The method always resolves — it never throws
  - On success: `{ success: true, data: TranslationResult, currentBalance?: number }`
  - On error: `{ success: false, reason: string, message: string, currentBalance?: number }`
  - `reason` values: "paymentRequired", "translationError", "requestTooLarge", "badRequest", "unauthorized", "forbidden", "rateLimited", "serverError", "networkError", "noApiKey"
- **`getLanguages()` now requires `apiKey` as its first parameter** (bug fix — previously no API key was sent)
  - New signature: `getLanguages(apiKey: string, options?: ...): Promise<ApiResponse<SupportedLanguagesResponse>>`
  - Returns structured `ApiResponse` instead of throwing; error reasons: `noApiKey`, `unauthorized`, `badRequest`, `networkError`
- **`getBalance()` no longer throws** — returns `ApiResponse<BalanceResponse>`; error reasons: `noApiKey`, `unauthorized`, `networkError`
- **`predictLanguages()` no longer throws** — returns `ApiResponse<Language[]>`; error reason: `networkError`

### Migration
```typescript
// translate() — Before (1.4.x)
try {
  const result = await service.translate(request, apiKey);
  if (!result) return; // null for 401/402
  console.log(result.translations);
} catch (e) {
  console.error(e.message); // thrown for 400/413/500
}

// translate() — After (1.5.0)
const response = await service.translate(request, apiKey);
if (!response.success) {
  console.error(response.message, '| reason:', response.reason);
  return;
}
console.log(response.data.translations);

// getBalance() — Before (1.4.x)
const { currentBalance } = await service.getBalance(apiKey); // threw on error

// getBalance() — After (1.5.0)
const result = await service.getBalance(apiKey);
if (!result.success) console.error(result.reason);
else console.log(result.data.currentBalance);

// getLanguages() — Before (1.4.x)
const { languages } = await service.getLanguages(options); // no apiKey, threw on error

// getLanguages() — After (1.5.0)
const result = await service.getLanguages(apiKey, options);
if (!result.success) console.error(result.reason);
else console.log(result.data.languages);
```

## [1.4.0] - 2026-04-02

### Added
- **Initial Package Release** - Core library extracted from `ai-l10n` as independent package
  - `L10nTranslationService` — low-level translation API client
    - `TranslationRequest` now includes optional `format?: string` field for specifying localization file format (e.g., `"json"`, `"arb"`, `"po"`, `"yaml"`, `"xliff"`)
  - `ILogger` interface — dependency injection for logging
  - `ConsoleLogger` — default console-based logger implementation
  - `languageUtils` — BCP 47 language code normalization and validation
    - `validateLanguageCode(code)` and `normalizeLanguageCode(code)` are now the canonical location for these utilities (previously also exposed as wrapper methods on `I18nProjectManager` in `ai-l10n-sdk`)
  - `constants` — `URLS` and `CONFIG` shared configuration
  - Complete TypeScript type definitions
