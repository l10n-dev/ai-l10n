import { ConsoleLogger } from "./consoleLogger.js";
import { URLS } from "./constants.js";
import { ILogger } from "./logger.js";
import {
  checkApiKey,
  handleErrorResponse,
  parseErrorBody,
} from "./serviceHelpers.js";

/**
 * Supported file schema formats for translation requests.
 * Used to enable schema-specific translation handling.
 */
export enum FileSchema {
  /** OpenAPI specification format */
  OpenAPI = "openApi",
  /** Flutter ARB (Application Resource Bundle) format */
  ARBFlutter = "arbFlutter",
}

// API Types based on the OpenAPI specification

/**
 * A single glossary entry mapping a source term to a preferred target translation.
 */
export interface GlossaryEntry {
  /** The term in the source language to be translated. Max length: 255. */
  sourceTerm: string;
  /** The preferred translation of the term in the target language. Max length: 255. */
  targetTerm: string;
  /**
   * Optional context to clarify the meaning when the term is ambiguous.
   * Example: 'bank' could mean 'financial institution' or 'river bank'. Max length: 500.
   */
  context?: string | null;
}

/**
 * A terminology entry specifying a preferred term and disallowed synonyms.
 */
export interface TerminologyEntry {
  /** The preferred term to use in translations. */
  term: string;
  /** Disallowed synonyms that should be replaced by `term`. */
  synonyms?: string[];
}

export interface TranslationRequest {
  /** The text content to be translated. Can be in JSON, YAML, PO, ARB, or other supported formats. */
  sourceStrings: string;

  /** BCP-47 code of the target language (e.g., "es", "fr-FR") */
  targetLanguageCode: string;

  /** Use contractions (e.g., "don't" vs "do not") */
  useContractions?: boolean;

  /** Use shortened forms when translation is longer than source text */
  useShortening?: boolean;

  /**
   * Review each translated string against its source and fix critical and major errors.
   * Enabled by default; adds processing time but no charge. Available on Standard and higher
   * plans, ignored on lower plans.
   */
  useLlmJudge?: boolean;

  /** Generate plural forms for i18next */
  generatePluralForms?: boolean;

  /** Translate metadata along with UI strings (e.g., ARB `@key` descriptions) */
  translateMetadata?: boolean;

  /** Identifies the client or integration making the translation request.
   * Used for tracking and analytics as part of the Developer Affiliate Program. Max length: 20.
   */
  client?: string;

  /** Indicates whether to translate only new and changed strings */
  translateOnlyNewStrings?: boolean;

  /** Existing target strings (for translating only new and changed strings) */
  targetStrings?: string | null;
  schema?: FileSchema | null;

  /**
   * Localization file format (e.g., "json", "arb", "po", "yaml", "xml").
   * If not specified, auto-detected from sourceStrings content.
   * See the [supported formats table](https://l10n.dev/ws/translate-i18n-files#supported-formats).
   */
  format?: string | null;

  /**
   * BCP-47 code of the source language (e.g., "en", "en-US", "zh-Hans-CN").
   * If not specified, the source language will be auto-detected from `sourceStrings` content.
   */
  sourceLanguageCode?: string | null;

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
   * The scope of the translation request.
   * When `translateOnlyNewStrings` is true, the scope determines which strings are considered new/changed.
   * It allows for more granular control over which strings are translated.
   * It can be a file name, namespace, or any other identifier.
   */
  scope?: string | null;
}

export interface TranslationResult {
  targetLanguageCode: string;

  /** Translated content as a string in the same format as source strings */
  translations?: string;
  usage: TranslationUsage;
  finishReason: FinishReason;
  completedChunks: number;
  totalChunks: number;
  remainingBalance?: number;
  /**
   * Source strings that were filtered out due to content policy violations or length limits.
   * Populated when the finish reason is 'contentFilter' or 'length'.
   * Raw text in the same format as the input (JSON, YAML, PO, etc.).
   */
  filteredStrings?: string;
}

export interface TranslationUsage {
  charsUsed: number;
  details: {
    sourceStringsCharCount: number;
    terminologyCharCount: number;
    glossaryCharCount: number;
    instructionCharCount: number;
  };
}

export enum FinishReason {
  stop = "stop",
  length = "length",
  contentFilter = "contentFilter",
  error = "error",
}

export interface Language {
  code: string;
  name: string;
}

export interface LanguagePredictionResponse {
  languages: Language[];
}

// ── Supported Languages (v2/languages) ──────────────────────────────────────

export type LanguageProficiencyLevel =
  | "strong"
  | "high"
  | "moderate"
  | "limited";

export interface Region {
  code: string | null;
  name: string | null;
  nativeName: string | null;
}

export interface Script {
  code: string | null;
  name: string | null;
  nativeName: string | null;
}

export interface SupportedLanguage {
  code: string | null;
  name: string | null;
  nativeName: string | null;
  level?: LanguageProficiencyLevel;
  regions?: Region[] | null;
  scripts?: Script[] | null;
}

export interface SupportedLanguagesResponse {
  languages: SupportedLanguage[];
}

// ── Balance ──────────────────────────────────────────────────────────────────

export interface BalanceResponse {
  /** Current balance of characters available for translation. */
  currentBalance: number;
}

// ── Generic API Response ─────────────────────────────────────────────────────

/**
 * Discriminated union returned by all public service methods.
 * Check `success` to narrow to the data or error branch.
 */
export type ApiResponse<T> =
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
        | "notFound"
        | "rateLimited"
        | "serverError"
        | "networkError"
        | "noApiKey";
      message: string;
    };

// ── Translation Response ─────────────────────────────────────────────────────

/**
 * Response from translate(). Extends ApiResponse<TranslationResult> with an
 * optional currentBalance field present on both the success and error branches.
 *
 * On success: data contains the TranslationResult; currentBalance is the remaining balance.
 * On error: reason and message describe the failure; currentBalance is set on 402 errors.
 */
export type TranslationResponse = ApiResponse<TranslationResult> & {
  currentBalance?: number;
};

// ── Translation Service ─────────────────────────────────────────────────────

export class L10nTranslationService {
  constructor(private readonly logger: ILogger = new ConsoleLogger()) {}

  async getBalance(apiKey: string): Promise<ApiResponse<BalanceResponse>> {
    const apiKeyError = checkApiKey(apiKey, this.logger);
    if (apiKeyError) {
      return apiKeyError;
    }

    this.logger.logInfo("Fetching current balance");

    const response = await fetch(`${URLS.API_BASE}/v2/balance`, {
      headers: {
        "X-API-Key": apiKey,
      },
    });

    if (!response.ok) {
      return handleErrorResponse(response, "Get balance", this.logger);
    } else {
      this.logger.logInfo("Successfully fetched current balance");
    }
    const result = (await response.json()) as BalanceResponse;
    return { success: true, data: result };
  }

  async getLanguages(
    apiKey: string,
    options?: {
      codes?: string[];
      proficiencyLevels?: LanguageProficiencyLevel[];
    },
  ): Promise<ApiResponse<SupportedLanguagesResponse>> {
    const apiKeyError = checkApiKey(apiKey, this.logger);
    if (apiKeyError) {
      return apiKeyError;
    }

    const url = new URL(`${URLS.API_BASE}/v2/languages`);
    if (options?.codes) {
      for (const c of options.codes) {
        url.searchParams.append("c", c);
      }
    }
    if (options?.proficiencyLevels) {
      for (const p of options.proficiencyLevels) {
        url.searchParams.append("p", p);
      }
    }

    this.logger.logInfo(
      `Fetching supported languages with filters - codes: ${
        options?.codes ? options.codes.join(",") : "none"
      }, proficiency levels: ${
        options?.proficiencyLevels
          ? options.proficiencyLevels.join(",")
          : "none"
      }`,
    );

    const response = await fetch(url.toString(), {
      headers: {
        "X-API-Key": apiKey,
      },
    });

    if (!response.ok) {
      return handleErrorResponse(response, "Get languages", this.logger);
    }
    const result = (await response.json()) as SupportedLanguagesResponse;
    this.logger.logInfo(
      `Successfully fetched ${result.languages.length} languages`,
    );
    return { success: true, data: result };
  }

  async predictLanguages(
    input: string,
    limit: number = 10,
  ): Promise<ApiResponse<Language[]>> {
    const url = new URL(`${URLS.API_BASE}/v2/languages/predict`);
    url.searchParams.append("input", input);
    url.searchParams.append("limit", limit.toString());

    this.logger.logInfo(
      `Predicting languages for input (${input.length} characters)`,
    );

    const response = await fetch(url.toString());

    if (!response.ok) {
      return handleErrorResponse(response, "Predict languages", this.logger);
    }
    const result: LanguagePredictionResponse =
      (await response.json()) as LanguagePredictionResponse;

    this.logger.logInfo(
      `Successfully predicted ${result.languages.length} languages`,
    );
    return { success: true, data: result.languages };
  }

  async translate(
    request: TranslationRequest,
    apiKey: string,
  ): Promise<TranslationResponse> {
    const apiKeyError = checkApiKey(apiKey, this.logger);
    if (apiKeyError) {
      return apiKeyError;
    }

    this.logger.logInfo(
      `Starting translation to ${request.targetLanguageCode}`,
    );

    if (!request.client) {
      request.client = "ai-l10n-core-npmjs";
    }

    const response = await fetch(`${URLS.API_BASE}/v2/translate`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-API-Key": apiKey,
      },
      body: JSON.stringify(request),
    });

    if (response.ok) {
      const result = (await response.json()) as TranslationResult;
      const currentBalance = result?.remainingBalance;

      // Note: FinishReason.contentFilter and FinishReason.length return partial results with filteredStrings populated, so we treat them as success cases.
      // Only FinishReason.error is treated as an error status.
      if (!result || result.finishReason === FinishReason.error) {
        const message = "Translation failed due to an error.";
        this.logger.showAndLogError(message);
        return {
          success: false,
          reason: "translationError",
          message,
          currentBalance,
        };
      }

      if (result.finishReason !== FinishReason.stop) {
        this.logger.logWarning(
          `Translation finished with reason: ${result.finishReason}`,
        );
      } else {
        this.logger.logInfo(
          `Translation to ${request.targetLanguageCode} completed successfully`,
        );
      }

      return { success: true, data: result, currentBalance };
    }

    if (response.status === 402) {
      this.logger.logWarning(
        `Translation error - ${response.status} ${response.statusText}`,
      );
      const errorData = await parseErrorBody(response, this.logger);
      let message =
        "Not enough characters remaining for this translation. You can try translating a smaller portion of your content, or upgrade your plan or renew early on the Billing page (unused characters carry over).";
      const requiredBalance = errorData?.data?.requiredBalance as number;
      const currentBalance = errorData?.data?.currentBalance as number;
      if (requiredBalance && currentBalance !== undefined) {
        message = `This translation requires ${requiredBalance.toLocaleString()} characters, but you only have ${currentBalance.toLocaleString()} characters available. You can try translating a smaller portion of your content, or upgrade your plan or renew early on the Billing page (unused characters carry over).`;
      }
      this.logger.showAndLogError(
        message,
        !requiredBalance ? errorData : undefined,
        "",
        "Visit l10n.dev",
        URLS.PRICING,
      );
      return {
        success: false,
        reason: "paymentRequired",
        message,
        currentBalance,
      };
    } else if (response.status === 413) {
      this.logger.logWarning(
        `Translation error - ${response.status} ${response.statusText}`,
      );
      const errorData = await parseErrorBody(response, this.logger);
      const message = "Request too large. Maximum request size is 5 MB.";
      this.logger.showAndLogError(message, errorData);
      return { success: false, reason: "requestTooLarge", message };
    }

    return handleErrorResponse(response, "Translate", this.logger);
  }
}
