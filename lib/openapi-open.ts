import { EXAMPLE_ANSWERS, GUIDED_QUESTIONS } from "./guided";
import { STAGES } from "./library";

/**
 * The keyless half of the OpenAPI spec: the guided plan, the library and the
 * MCP address. Built from the same question list the code uses.
 */

const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` });
const jsonBody = (schema: object) => ({ "application/json": { schema } });

export const OPEN_TAGS = [
  { name: "guided", description: "A strategy and 7-day plan from a person's own answers. No AI, no key." },
  { name: "library", description: "Free marketing prompts and agent skills. No key." },
];

export const OPEN_PATHS = {
  "/api/guided": {
    get: {
      tags: ["guided"],
      operationId: "getGuidedQuestions",
      summary: "Get the questions to ask before building a plan",
      responses: {
        "200": {
          description: "The questions in order, with hints and one full set of example answers.",
          content: jsonBody({
            type: "object",
            required: ["questions", "example_answers"],
            properties: {
              about: { type: "string" },
              questions: { type: "array", items: ref("GuidedQuestion") },
              example_answers: ref("GuidedAnswers"),
            },
          }),
        },
      },
    },
    post: {
      tags: ["guided"],
      operationId: "buildGuidedPlan",
      summary: "Turn a person's answers into a strategy and a 7-day plan",
      description:
        "No AI and no key: the answers finish a set of sentences, and the sentences make the plan. " +
        "Ask the person, and never make an answer up. Nothing is stored.",
      requestBody: { required: true, content: jsonBody(ref("GuidedAnswers")) },
      responses: {
        "200": {
          description: "The plan, as JSON and as markdown.",
          content: jsonBody({
            type: "object",
            required: ["kerf", "markdown", "notice"],
            properties: {
              kerf: ref("Kerf"),
              markdown: { type: "string" },
              notice: { type: "string", description: "Pass this on: the plan comes from answers, not research." },
            },
          }),
        },
        "400": { $ref: "#/components/responses/BadRequest" },
        "413": { $ref: "#/components/responses/PayloadTooLarge" },
        "422": {
          description:
            "Answers are missing (`refused: false`), or a competitor could copy the idea and lose nothing " +
            "(`refused: true`). Work through `problems` with the person and send again.",
          content: jsonBody({
            type: "object",
            required: ["error", "refused", "problems"],
            properties: {
              error: { type: "string" },
              refused: { type: "boolean" },
              problems: {
                type: "array",
                items: {
                  type: "object",
                  required: ["field", "message"],
                  properties: {
                    field: { type: "string" },
                    message: { type: "string" },
                    prompt: { type: "string", description: "Slug of a library prompt that helps with this." },
                  },
                },
              },
            },
          }),
        },
        "429": { $ref: "#/components/responses/RateLimited" },
      },
    },
  },
  "/api/library": {
    get: {
      tags: ["library"],
      operationId: "searchLibrary",
      summary: "List or search the prompts and skills",
      parameters: [
        { in: "query", name: "q", schema: { type: "string" }, description: "Plain words, like `homepage headline`." },
        { in: "query", name: "stage", schema: { type: "string", enum: STAGES.map((s) => s.id) } },
        { in: "query", name: "kind", schema: { type: "string", enum: ["prompt", "skill"] } },
      ],
      responses: {
        "200": {
          description: "Matching items, best first. Fetch `text_url` for the full text.",
          content: jsonBody({
            type: "object",
            required: ["count", "items"],
            properties: {
              about: { type: "string" },
              stages: { type: "array", items: { type: "object" } },
              count: { type: "integer" },
              items: { type: "array", items: ref("LibraryItem") },
            },
          }),
        },
      },
    },
  },
  "/api/library/{slug}": {
    get: {
      tags: ["library"],
      operationId: "getLibraryItem",
      summary: "Get one prompt or skill with its full text",
      parameters: [{ in: "path", name: "slug", required: true, schema: { type: "string" }, example: "find-your-gap" }],
      responses: {
        "200": {
          description: "The item.",
          content: jsonBody({
            allOf: [ref("LibraryItem"), { type: "object", required: ["text"], properties: { text: { type: "string" } } }],
          }),
        },
        "404": { description: "No item with that slug.", content: jsonBody(ref("Error")) },
      },
    },
  },
};

export const OPEN_SCHEMAS = {
  GuidedAnswers: {
    type: "object",
    required: GUIDED_QUESTIONS.filter((q) => q.required).map((q) => q.field),
    properties: Object.fromEntries(
      GUIDED_QUESTIONS.map((q) => [
        q.field,
        {
          description: `${q.question}${q.starts ? ` Finishes "${q.starts} ...".` : ""} ${q.hint}`,
          ...(q.type === "list"
            ? {
                type: "array",
                items: { type: "string", maxLength: q.max },
                minItems: q.min_items,
                maxItems: q.max_items,
              }
            : { type: "string", maxLength: q.max }),
        },
      ])
    ),
    example: EXAMPLE_ANSWERS,
  },
  GuidedQuestion: {
    type: "object",
    required: ["field", "type", "question", "hint", "required"],
    properties: {
      field: { type: "string" },
      type: { type: "string", enum: ["text", "list", "choice"] },
      question: { type: "string" },
      starts: { type: "string", description: "The start of the sentence that the answer finishes." },
      hint: { type: "string" },
      example: {},
      required: { type: "boolean" },
      max: { type: "integer" },
      options: { type: "array", items: { type: "string" } },
    },
  },
  LibraryItem: {
    type: "object",
    required: ["kind", "slug", "title", "summary", "stage", "url", "text_url"],
    properties: {
      kind: { type: "string", enum: ["prompt", "skill"] },
      slug: { type: "string" },
      title: { type: "string" },
      summary: { type: "string" },
      stage: { type: "string", enum: STAGES.map((s) => s.id) },
      needs: { type: "string" },
      gives: { type: "string" },
      next: { type: "array", items: { type: "string" }, description: "Slugs that make sense after this one." },
      description: { type: "string" },
      url: { type: "string", format: "uri" },
      text_url: { type: "string", format: "uri" },
      zip_url: { type: "string", format: "uri" },
    },
  },
};
