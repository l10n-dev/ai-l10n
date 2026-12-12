import * as fs from "fs";
import * as path from "path";
import { ApiKeyManager } from "./apiKeyManager.js";
import {
  I18nProjectManager,
  LanguageDetectionOptions,
} from "./i18nProjectManager.js";
import {
  L10nTranslationService,
  TranslationRequest,
  TranslationResult,
  FileSchema,
  FinishReason,
  URLS,
  ConsoleLogger,
  ILogger,
  validateLanguageCode,
  normalizeLanguageCode,
  GlossaryEntry,
  TerminologyEntry,
} from "ai-l10n-core";

/**
 * Configuration options for translation
 */
export interface TranslationConfig {
  /**
   * Path to the source file to translate (JSON, JSONC, PO, YAML, XML, XLIFF, ARB, etc.)
   */
  sourceFile: string;

  /**
   * Target language codes (e.g., ["es", "fr", "de"])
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
   * Content filtering operates automatically and does not constitute editorial control.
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
   * With `translateOnlyNewStrings`, only new and changed strings are charged; on the Pro plan the
   * glossary is built from the whole content for more context.
   * When false (default), an internal glossary is generated only for large content that exceeds the AI
   * chunk size, at no extra cost. (default: false)
   */
  generateGlossary?: boolean;

  /**
   * Glossary entries to apply during translation.
   * - `null` or omitted: use the active glossary for this language pair.
   * - Empty array `[]`: disable glossary translation entirely.
   * - One or more entries: replace the active glossary for this request.
   * Manage saved glossaries at https://l10n.dev/ws/translation-glossary
   */
  glossary?: GlossaryEntry[] | null;

  /**
   * A list of terms to use for consistent translations.
   * Synonyms listed per entry will be replaced by the preferred term.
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

/**
 * Result of a single translation operation
 */
export interface TranslationOutput {
  success: boolean;
  language: string;
  outputPath?: string;
  filteredStringsPath?: string;
  charsUsed?: number;
  usageDetails?: {
    sourceStringsCharCount: number;
    terminologyCharCount: number;
    glossaryCharCount: number;
    instructionCharCount: number;
  };
  error?: string;
}

/**
 * Result of translate operation
 */
export interface TranslationSummary {
  success: boolean;
  results: TranslationOutput[];
  totalCharsUsed: number;
  remainingBalance?: number;
}

/**
 * Main class for AI-powered localization
 */
export class AiTranslator {
  private apiKeyManager: ApiKeyManager;
  private translationService: L10nTranslationService;
  private i18nProjectManager: I18nProjectManager;

  constructor(private readonly logger: ILogger = new ConsoleLogger()) {
    this.apiKeyManager = new ApiKeyManager(this.logger);
    this.translationService = new L10nTranslationService(this.logger);
    this.i18nProjectManager = new I18nProjectManager(this.logger);
  }

  /**
   * Translate a localization file to one or more target languages
   * @param config Translation configuration
   * @param authOptions Authentication options
   *  - apiKey: Optional API key to use for this translation. If not provided, will be retrieved from environment variable or stored config.
   *  - client: Identifies the client or integration making the translation request. Used for tracking and analytics as part of the Developer Affiliate Program. Max length: 20
   * @returns Translation summary with results for each target language
   */
  async translate(
    config: TranslationConfig,
    authOptions?: { apiKey?: string; client?: string },
  ): Promise<TranslationSummary> {
    const verbose = config.verbose ?? false;

    try {
      // Validate source file
      if (!config.sourceFile) {
        throw new Error("sourceFile is required");
      }

      const sourceFilePath = path.resolve(config.sourceFile);
      if (!fs.existsSync(sourceFilePath)) {
        throw new Error(`Source file not found: ${sourceFilePath}`);
      }

      const fileExtension = path.extname(sourceFilePath);
      const format = fileExtension.slice(1);

      if (verbose) {
        this.logger.logInfo(`📂 Source file: ${sourceFilePath}`);
      }

      // Ensure API key is available
      const apiKey =
        authOptions?.apiKey ?? (await this.apiKeyManager.ensureApiKey());
      const client = authOptions?.client;

      // Determine target languages
      let sourceLanguageCode = config.sourceLanguageCode;
      let targetLanguages = config.targetLanguages;
      const detectionOptions: LanguageDetectionOptions = {
        languageCodeRegex: config.languageCodeRegex,
      };

      if (!targetLanguages || targetLanguages.length === 0) {
        // Auto-detect from project structure
        targetLanguages = this.i18nProjectManager.detectLanguagesFromProject(
          sourceFilePath,
          detectionOptions,
        );

        if (targetLanguages.length === 0) {
          throw new Error(
            "No target languages found. Please specify targetLanguages in config or ensure your project has the proper structure (e.g., folders named with language codes, files named with language codes, or file names containing language codes such as emails.en.json). You can also set languageCodeRegex to describe how your file names embed the language code.",
          );
        }

        // Auto-detect source language code from file path if not provided
        // If we can detect target languages from the project structure, we can also attempt to detect the source language code from the file path.
        if (!sourceLanguageCode) {
          sourceLanguageCode =
            this.i18nProjectManager.extractLanguageCodeFromPath(
              sourceFilePath,
              detectionOptions,
            );
        }

        this.logger.logInfo(
          `✨ Auto-detected target languages from project structure: ${targetLanguages.join(
            ", ",
          )}`,
        );
      }

      // Validate language codes
      for (const lang of targetLanguages) {
        if (!validateLanguageCode(lang)) {
          throw new Error(`Invalid language code: ${lang}`);
        }
      }

      if (verbose) {
        this.logger.logInfo(
          `🎯 Target languages: ${targetLanguages.join(", ")}`,
        );
      }

      // Prepare configuration
      const useContractions = config.useContractions ?? true;
      const useShortening = config.useShortening ?? false;
      const useLlmJudge = config.useLlmJudge ?? true;
      const generatePluralForms = config.generatePluralForms ?? false;
      const translateMetadata = config.translateMetadata ?? false;
      const saveFilteredStrings = config.saveFilteredStrings ?? true;
      const translateOnlyNewStrings = config.translateOnlyNewStrings ?? false;
      const generateGlossary = config.generateGlossary ?? false;
      const glossary = config.glossary;
      const terminology = config.terminology;
      const instruction = config.instruction;
      const replace = config.replace ?? false;

      if (verbose) {
        this.logger.logInfo(`Configuration:
  - Use contractions: ${useContractions}
  - Use shortening: ${useShortening}
  - Use LLM judge: ${useLlmJudge}
  - Generate plural forms: ${generatePluralForms}
  - Translate metadata: ${translateMetadata}
  - Save filtered strings: ${saveFilteredStrings}
  - Translate only new strings: ${translateOnlyNewStrings}
  - Source language: ${sourceLanguageCode ?? "auto-detect"}
  - Language code regex: ${config.languageCodeRegex ?? "auto-detect"}
  - Generate glossary: ${generateGlossary}
  - Glossary entries: ${glossary === undefined ? "use active" : glossary === null ? "use active" : glossary.length === 0 ? "disabled" : `${glossary.length} entries`}
  - Terminology entries: ${terminology?.length ?? 0}
  - Instruction: ${instruction ?? "use active"}
  - Replace existing translations: ${replace}`);
      }

      // Perform translations in parallel
      const totalLanguages = targetLanguages.length;

      const translationPromises = targetLanguages.map(
        async (targetLanguage, i) => {
          const targetFilePath = this.i18nProjectManager.generateTargetFilePath(
            sourceFilePath,
            targetLanguage,
            detectionOptions,
          );

          try {
            this.logger.logInfo(
              `\n🌐 Translating (${
                i + 1
              }/${totalLanguages}) to ${targetLanguage}...`,
            );

            const result = await this.performTranslation(
              apiKey!,
              sourceFilePath,
              targetLanguage,
              targetFilePath,
              translateOnlyNewStrings,
              useContractions,
              useShortening,
              useLlmJudge,
              generatePluralForms,
              translateMetadata,
              saveFilteredStrings,
              format,
              verbose,
              sourceLanguageCode,
              generateGlossary,
              glossary,
              terminology,
              instruction,
              replace,
              client,
            );

            return result;
          } catch (error) {
            this.logger.showAndLogError(
              `Translation to ${targetLanguage} failed`,
              error,
            );
            return {
              success: false,
              language: targetLanguage,
              error: error instanceof Error ? error.message : "Unknown error",
            };
          }
        },
      );

      // Wait for all translations to complete
      const results = await Promise.all(translationPromises);

      // Calculate totals
      let totalCharsUsed = 0;
      let remainingBalance: number | undefined;

      for (const result of results) {
        totalCharsUsed += result.charsUsed || 0;
        if (
          result.remainingBalance !== undefined &&
          result.remainingBalance !== null &&
          result.remainingBalance < (remainingBalance ?? Infinity)
        ) {
          remainingBalance = result.remainingBalance;
        }
      }

      // Summary
      const successCount = results.filter((r) => r.success).length;
      this.logger.logInfo(`\n${"=".repeat(50)}`);
      this.logger.logInfo(`📊 Translation Summary`);
      this.logger.logInfo(`${"=".repeat(50)}`);
      this.logger.logInfo(
        `✅ Successful: ${successCount}/${targetLanguages.length}`,
      );
      this.logger.logInfo(
        `📝 Total characters used: ${totalCharsUsed.toLocaleString()}`,
      );
      if (remainingBalance !== undefined && remainingBalance !== null) {
        this.logger.logInfo(
          `💰 Remaining balance: ${remainingBalance.toLocaleString()} characters`,
        );
      }

      if (successCount < targetLanguages.length) {
        const failedLanguages = results
          .filter((r) => !r.success)
          .map((r) => r.language);
        this.logger.logWarning(`Failed: ${failedLanguages.join(", ")}`);
      }

      return {
        success: successCount > 0,
        results,
        totalCharsUsed,
        remainingBalance,
      };
    } catch (error) {
      this.logger.showAndLogError("Translation failed", error);
      return {
        success: false,
        results: [],
        totalCharsUsed: 0,
      };
    }
  }

  private async performTranslation(
    apiKey: string,
    sourceFilePath: string,
    targetLanguage: string,
    targetFilePath: string,
    translateOnlyNewStrings: boolean,
    useContractions: boolean,
    useShortening: boolean,
    useLlmJudge: boolean,
    generatePluralForms: boolean,
    translateMetadata: boolean,
    saveFilteredStrings: boolean,
    format: string,
    verbose: boolean,
    sourceLanguageCode: string | null | undefined,
    generateGlossary: boolean,
    glossary: GlossaryEntry[] | null | undefined,
    terminology: TerminologyEntry[] | null | undefined,
    instruction: string | null | undefined,
    replace: boolean,
    client?: string,
  ): Promise<TranslationOutput & { remainingBalance?: number }> {
    // Read source file
    const sourceContent = fs.readFileSync(sourceFilePath, "utf8");
    const sourceFileName = path.basename(sourceFilePath);

    // Check if target file exists and read it if updating
    let targetStrings: string | undefined = undefined;
    if (
      (translateOnlyNewStrings || generateGlossary) &&
      fs.existsSync(targetFilePath)
    ) {
      targetStrings = fs.readFileSync(targetFilePath, "utf8");
      if (verbose && translateOnlyNewStrings) {
        this.logger.logInfo(`  📄 Updating existing file: ${targetFilePath}`);
      }
    }

    // Normalize language code for API
    const normalizedLanguage = normalizeLanguageCode(targetLanguage);

    // Prepare translation request
    const request: TranslationRequest = {
      sourceStrings: sourceContent,
      targetLanguageCode: normalizedLanguage,
      sourceLanguageCode: sourceLanguageCode ?? null,
      useContractions,
      useShortening,
      useLlmJudge,
      generatePluralForms,
      translateMetadata,
      client: client ?? "ai-l10n-sdk-npmjs",
      translateOnlyNewStrings,
      targetStrings,
      schema: format === "arb" ? FileSchema.ARBFlutter : null,
      format,
      generateGlossary,
      glossary,
      terminology,
      instruction,
      scope: sourceFileName,
    };

    // Call translation service
    const response = await this.translationService.translate(request, apiKey);

    if (!response.success) {
      return {
        success: false,
        language: targetLanguage,
        error: response.message ?? "Translation service returned no result",
      };
    }

    const result = response.data;
    if (!result.translations) {
      return {
        success: false,
        language: targetLanguage,
        error: "No translation results received",
      };
    }

    // Determine output path
    let outputPath = targetFilePath;
    if (!translateOnlyNewStrings && !replace) {
      outputPath = this.i18nProjectManager.getUniqueFilePath(targetFilePath);
    }

    // Save translated file
    fs.writeFileSync(outputPath, result.translations, "utf8");

    // Handle filtered strings
    let filteredStringsPath: string | undefined;
    if (result.filteredStrings) {
      filteredStringsPath = this.handleFilteredStrings(
        result,
        outputPath,
        saveFilteredStrings,
      );
    }

    const charsUsed = result.usage.charsUsed || 0;
    const usageDetails = result.usage.details;
    const sourceCount = usageDetails.sourceStringsCharCount || 0;
    const glossaryCount = usageDetails.glossaryCharCount || 0;
    const terminologyCount = usageDetails.terminologyCharCount || 0;
    const instructionCount = usageDetails.instructionCharCount || 0;
    this.logger.logInfo(`  ✅ Saved to: ${outputPath}`);
    this.logger.logInfo(
      `  📊 Characters used: ${charsUsed.toLocaleString()} (content ${sourceCount.toLocaleString()}, glossary ${glossaryCount.toLocaleString()}, instruction ${instructionCount.toLocaleString()}, terminology ${terminologyCount.toLocaleString()})`,
    );

    return {
      success: true,
      language: targetLanguage,
      outputPath,
      filteredStringsPath,
      charsUsed,
      usageDetails,
      remainingBalance: response.currentBalance,
    };
  }

  private handleFilteredStrings(
    result: TranslationResult,
    targetFilePath: string,
    saveFilteredStrings: boolean,
  ): string | undefined {
    let reasonMessage: string;
    if (result.finishReason === FinishReason.contentFilter) {
      reasonMessage = "content policy violations";
    } else if (result.finishReason === FinishReason.length) {
      reasonMessage = "AI context limit was reached (content too long)";
    } else {
      return;
    }

    const filteredStringsContent = result.filteredStrings ?? "";
    this.logger.logWarning(
      `Some strings were excluded due to ${reasonMessage}`,
    );
    if (result.finishReason === FinishReason.contentFilter) {
      this.logger.logInfo(
        `  ℹ️ View content policy at: ${URLS.CONTENT_POLICY}`,
      );
    }

    if (saveFilteredStrings) {
      const ext = path.extname(targetFilePath);
      const base = path.basename(targetFilePath, ext);
      const dir = path.dirname(targetFilePath);
      const filteredPath = path.join(dir, `${base}.filtered${ext}`);

      fs.writeFileSync(filteredPath, filteredStringsContent, "utf8");
      this.logger.logInfo(`  📝 Filtered strings saved to: ${filteredPath}`);
      return filteredPath;
    } else {
      this.logger.logInfo(`  📝 Filtered strings:\n${filteredStringsContent}`);
    }
  }
}
