import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { AiTranslator, URLS } from "ai-l10n-sdk";
import { McpLogger } from "../logger.js";
import { buildMcpResponse, buildErrorResponse } from "../utils/response.js";

const TranslateInputSchema = z
  .object({
    sourceFile: z
      .string()
      .describe(
        "Absolute or relative path to the source i18n file (JSON, JSONC, ARB, YAML, PO, XLIFF, MD, etc.)",
      ),
    targetLanguages: z
      .array(z.string())
      .optional()
      .describe(
        "BCP-47 language codes e.g. ['es','fr','de']. Auto-detected from project structure if omitted.",
      ),
    translateOnlyNewStrings: z
      .boolean()
      .optional()
      .describe(
        "Only translate new/changed strings, skipping strings that already exist in the target file. " +
          "Saves character quota. Default false. " +
          "Note: on first run, only added strings are translated because the hash table is empty.",
      ),
    generateGlossary: z
      .boolean()
      .optional()
      .describe(
        "Generate and save a glossary from this translation for consistent future translations. " +
          "With translateOnlyNewStrings, only new and changed strings are charged. Default false.",
      ),
    instruction: z
      .string()
      .max(1000)
      .optional()
      .describe(
        "Linguistic instruction for this translation e.g. 'Use formal tone, never translate Dashboard'. " +
          "Overrides the active saved instruction for this request. Max 1000 characters.",
      ),
    generatePluralForms: z
      .boolean()
      .optional()
      .describe(
        "Generate plural form strings with suffixes (e.g. for i18next). " +
          "Do not enable for strict source-to-target mapping. Default false.",
      ),
    useShortening: z
      .boolean()
      .optional()
      .describe("Allow shorter translations where appropriate. Default false."),
    useLlmJudge: z
      .boolean()
      .optional()
      .describe(
        "Review each translation with an LLM judge and fix critical and major errors (meaning, omissions, terminology, grammar, placeholders, and locale conventions). Default true; adds time but no charge. Available on Standard and higher plans; ignored on lower plans.",
      ),
    translateMetadata: z
      .boolean()
      .optional()
      .describe(
        "Translate metadata entries along with UI strings (e.g. Flutter ARB @key descriptions). " +
          "When false (default), metadata entries are preserved unchanged in target files.",
      ),
    replace: z
      .boolean()
      .optional()
      .describe(
        "Replace existing target files in-place. When false (default), uniquely-named copies are created.",
      ),
    languageCodeRegex: z
      .string()
      .optional()
      .describe(
        "Regex locating the language code in file names, overriding the built-in detection. " +
          "Must contain a (?<language>...) named capture group, e.g. " +
          "'^common\\\\.(?<language>[\\\\w-]+)\\\\.json$'. " +
          "The text around the group is reused for target files, so common.en.json produces common.ru-RU.json. " +
          "Only needed when l10n_detect_project_structure reports an unknown structure even though " +
          "localization files exist.",
      ),
    verbose: z
      .boolean()
      .optional()
      .describe("Enable verbose SDK logging in the output. Default false."),
  })
  .strict();

type TranslateInput = z.infer<typeof TranslateInputSchema>;

export function registerTranslateTools(server: McpServer): void {
  server.registerTool(
    "l10n_translate_file",
    {
      title:
        "Translate i18n File, configs, md documents, and other text-based formats",
      description: `Translate an i18n source file to one or more target languages using l10n.dev AI.

Supports JSON, JSONC, Flutter ARB, YAML, PO (gettext), XLIFF, MD, and all other text-based localization formats.
Format is auto-detected from the file extension.

If sourceFile is omitted, scan the project for i18n source files. Common patterns to look for:
- \`locales/en.json\`, \`locales/en-US.json\` (flat file-based)
- \`locales/en/common.json\`, \`locales/en/messages.json\` (folder-based)
- \`locales/common.en.json\`, \`locales/en-US.common.json\` (language code inside the file name)
- \`app_en.arb\` (Flutter ARB)
- \`*.po\`, \`*.xliff\`, \`*.yaml\` files with language-code naming
- \`ai-l10n.config.json\` if it already exists (read it to find the declared source files)

For each candidate source file found, call \`l10n_detect_project_structure\` and collect:
- Structure type, source language code, and detected target languages
- Which target files already exist on disk

If no source files can be found, ask me which file to use before continuing.
If targetLanguages is omitted, and if target languages are not detected, ask me for them.

Show a brief summary of what was found before continuing.

PRE-TRANSLATION CHECKS — perform all of these BEFORE calling translate:

1. LINGUISTIC INSTRUCTIONS: If the user has not mentioned tone, style, or brand voice in this conversation,
   call l10n_list_instructions first. Check whether a saved instruction exists for each requested target
   language pair (source → target). If instructions exist for OTHER language pairs but NOT the requested
   targets, mention this gap explicitly. Ask the user in one sentence:
   "No instruction found for [language(s)] — would you like to set a tone/style rule before translating?
   (e.g. formal, casual, keep brand terms untranslated)"
   If yes, call l10n_create_instruction and pass the instruction text back via the 'instruction' parameter.
   If no or they want to skip, proceed without it.

2. GLOSSARY: If generateGlossary was not explicitly set by the user, call l10n_list_glossaries and check
   whether an active glossary exists for the requested target language pairs. If glossaries exist for OTHER
   language pairs but NOT the requested targets, mention this gap. Then ask the user:
   "No glossary found for [language(s)] — enabling glossary generation saves key terms for consistent
   future translations (with incremental mode, only new and changed strings are charged). Enable it for this run?"
   If yes, set generateGlossary: true. If no, proceed without it.
   Do this check BEFORE translating — do not suggest a rerun after the fact.

3. INCREMENTAL UPDATE: For JSON-based formats (.json, .jsonc, .arb) only: if the target language files
   already exist on disk and translateOnlyNewStrings was not explicitly set by the user, suggest enabling it:
   "Target files already exist — enable incremental mode to skip unchanged strings and save quota?"
   If yes, set translateOnlyNewStrings: true.

4. BALANCE: If the translation fails with paymentRequired (HTTP 402 / Insufficient balance), analyze
   the error message (it contains current balance and required balance). Suggest translating a smaller
   portion, or upgrading the plan or renewing early on the Billing page of the user's l10n.dev account
   (unused characters carry over). Plans: ${URLS.PRICING}

5. API KEY: If the error indicates unauthorized access or no API key, suggest creating an account
   and API key at ${URLS.API_KEYS} (new users get a 3-day free trial with 10,000 characters). Offer to store the key using the l10n_set_api_key tool.
   
POST-TRANSLATION CHECKS — perform all of these AFTER calling translate:

1. USAGE DETAILS: Always present a character usage breakdown to the user. For each entry in results[],
   report the output file path (outputPath) and a cost breakdown from usageDetails — omit zero values
   and use these descriptive labels:
     - sourceStringsCharCount  → "content"
     - glossaryCharCount       → "glossary applied"
     - instructionCharCount    → "linguistic instruction"
     - terminologyCharCount    → "terminology"
   Then report total characters used and remaining balance.

2. FILTERED STRINGS: If filteredStringsPath is present in any result, tell the user that some strings
   were excluded due to content policy violations and were saved to that path for manual review.`,
      inputSchema: TranslateInputSchema,
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: false,
        openWorldHint: true,
      },
    },
    async (args: TranslateInput) => {
      try {
        const logger = new McpLogger();
        const translator = new AiTranslator(logger);

        const summary = await translator.translate(
          {
            sourceFile: args.sourceFile,
            targetLanguages: args.targetLanguages,
            translateOnlyNewStrings: args.translateOnlyNewStrings,
            generateGlossary: args.generateGlossary,
            instruction: args.instruction,
            generatePluralForms: args.generatePluralForms,
            useShortening: args.useShortening,
            useLlmJudge: args.useLlmJudge,
            translateMetadata: args.translateMetadata,
            languageCodeRegex: args.languageCodeRegex,
            replace: args.replace,
            verbose: args.verbose ?? false,
          },
          { client: "ai-l10n-mcp-server" },
        );

        const logOutput = logger.flush();

        const structured: Record<string, unknown> = {
          ...summary,
          glossaryGenerated: args.generateGlossary ?? false,
        };

        const textParts: string[] = [];
        if (logOutput) textParts.push(logOutput);

        if (!summary.success && summary.results.length === 0) {
          textParts.push("❌ Translation failed. See details above.");
        }

        return buildMcpResponse(
          textParts.join("\n") || "Translation completed.",
          structured,
        );
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        return buildErrorResponse(message);
      }
    },
  );
}
