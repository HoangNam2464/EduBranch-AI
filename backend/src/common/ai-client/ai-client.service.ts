import {
  BadGatewayException,
  ConflictException,
  GatewayTimeoutException,
  HttpException,
  Injectable,
  Logger,
  UnprocessableEntityException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";

export interface ProcessIngestionPayload {
  material_id: string;
  s3_object_key: string;
  course_id: string;
  mime_type: string;
}

export interface ProcessIngestionResult {
  status: string;
  material_id: string;
  chunk_count: number;
}

export type ChallengeLocale = "vi" | "en";

export interface GenerateChallengePayload {
  session_id: string;
  reasoning_id?: string;
  review_submission_id?: string;
  course_id?: string;
  student_reasoning: string;
  case_context: string;
  round_number: number;
  retrieved_context?: string;
  previous_exchange?: Array<{ role: string; content: string }>;
  ui_locale?: ChallengeLocale;
  profile_locale?: ChallengeLocale;
}

export interface GenerateChallengeResult {
  counter_question: string;
  round_number: number;
  is_final_round: boolean;
}

export interface SuggestFeedbackPayload {
  learning_mode: "BRANCHING_STUDY" | "REVIEW_STUDY";
  case_title: string;
  case_context: string;
  student_work: string;
  lecturer_guidance?: string;
  locale?: ChallengeLocale;
}

export interface SuggestFeedbackResult {
  suggested_text: string;
  model: string;
}

@Injectable()
export class AiClientService {
  private readonly logger = new Logger(AiClientService.name);
  private readonly baseUrl: string;
  private readonly apiKey: string;

  constructor(private readonly configService: ConfigService) {
    this.baseUrl = this.configService.get<string>(
      "AI_SERVICE_BASE_URL",
      "http://localhost:8000",
    );
    this.apiKey = this.configService.get<string>(
      "AI_SERVICE_API_KEY",
      "changeme_internal_ai_service_api_key",
    );
  }

  async processMaterial(
    payload: ProcessIngestionPayload,
  ): Promise<ProcessIngestionResult> {
    const url = `${this.baseUrl}/internal/v1/ingestion/process`;
    this.logger.log(`Invoking AI Service ingestion: ${url} for material ${payload.material_id}`);

    const timeoutMs = this.resolveTimeoutMs("AI_INGESTION_TIMEOUT_MS", 60000);
    const controller = new AbortController();
    const timeoutHandle = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Internal-API-Key": this.apiKey,
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      if (!response.ok) {
        const errText = await response.text();
        this.logger.error(`AI Service ingestion failed (${response.status}): ${errText}`);
        throw new Error(`AI Service error (${response.status}): ${errText}`);
      }

      const data = (await response.json()) as ProcessIngestionResult;
      this.logger.log(`AI Service ingestion succeeded: ${data.chunk_count} chunks processed`);
      return data;
    } catch (err: any) {
      if (err?.name === "AbortError") {
        this.logger.error(`AI Service ingestion timed out after ${timeoutMs}ms for material ${payload.material_id}`);
        throw new Error(`AI Service ingestion timed out after ${timeoutMs}ms`);
      }
      throw err;
    } finally {
      clearTimeout(timeoutHandle);
    }
  }

  private resolveTimeoutMs(primaryKey: string, fallbackMs: number, secondaryKey?: string): number {
    const raw =
      this.configService.get<string | number | undefined>(primaryKey) ??
      (secondaryKey ? this.configService.get<string | number | undefined>(secondaryKey) : undefined);
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : fallbackMs;
  }

  async generateCase(payload: {
    material_ids: string[];
    course_id: string;
    learning_mode?: "BRANCHING_STUDY" | "REVIEW_STUDY";
    topic_hint?: string;
    num_nodes?: number;
    idempotency_key?: string;
  }): Promise<any> {
    const url = `${this.baseUrl}/internal/v1/generation/generate-case`;
    this.logger.log(
      `Invoking AI Service case generation: ${url} for course ${payload.course_id} (mode=${payload.learning_mode ?? "BRANCHING_STUDY"})`,
    );

    const timeoutMs = this.resolveTimeoutMs("AI_SERVICE_TIMEOUT_MS", 65000);
    const controller = new AbortController();
    const timeoutHandle = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Internal-API-Key": this.apiKey,
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      // QA-007 & Spec 020 T4: upstream 504 -> 504 GatewayTimeoutException;
      // upstream 422 -> sanitized 422 UnprocessableEntityException; other non-OK -> 502 BadGatewayException.
      if (!response.ok) {
        const errText = await response.text();
        this.logger.error(`AI Service generation failed (${response.status}): ${errText}`);
        if (response.status === 504) {
          throw new GatewayTimeoutException("The AI service did not answer in time");
        }
        if (response.status === 409) {
          let conflictCode = "";
          try {
            const parsed = JSON.parse(errText);
            conflictCode = String(parsed?.detail?.code ?? parsed?.code ?? "").trim();
          } catch {
            conflictCode = "";
          }
          const safe409Codes = new Set([
            "GENERATION_ALREADY_IN_PROGRESS",
            "IDEMPOTENCY_PARAMETER_MISMATCH",
          ]);
          const code = safe409Codes.has(conflictCode) ? conflictCode : undefined;
          throw new ConflictException({
            statusCode: 409,
            error: "Conflict",
            ...(code ? { code } : {}),
            message: "Case generation request conflicts with an active or existing request.",
          });
        }
        if (response.status === 422) {
          let upstreamCode = "";
          try {
            const parsed = JSON.parse(errText);
            upstreamCode = String(parsed?.detail?.code ?? parsed?.code ?? "").trim();
          } catch {
            upstreamCode = "";
          }
          if (upstreamCode === "EMBEDDING_MODEL_MISMATCH_REINDEX_REQUIRED") {
            throw new UnprocessableEntityException({
              statusCode: 422,
              error: "Unprocessable Entity",
              code: "EMBEDDING_MODEL_MISMATCH_REINDEX_REQUIRED",
              message:
                "Selected teaching materials were indexed with a different embedding model and must be re-uploaded before generating a case.",
            });
          }
          if (upstreamCode === "INVALID_GENERATED_STRUCTURE" || upstreamCode === "GENERATION_VALIDATION_FAILED") {
            throw new UnprocessableEntityException({
              code: "INVALID_GENERATED_STRUCTURE",
              message: "The AI service could not produce a valid case draft. Please try again.",
            });
          }
          const safe422Codes = new Set([
            "INSUFFICIENT_GROUNDING",
            "INSUFFICIENT_SOURCE_CONTEXT",
          ]);
          const code = safe422Codes.has(upstreamCode) ? upstreamCode : undefined;
          throw new UnprocessableEntityException({
            statusCode: 422,
            error: "Unprocessable Entity",
            ...(code ? { code } : {}),
            message:
              "Insufficient relevant content was found in the selected teaching materials to generate this case. Please check the materials or refine the topic.",
          });
        }
        throw new BadGatewayException("The AI service could not generate the case");
      }

      return await response.json();
    } catch (err: any) {
      if (err instanceof HttpException) throw err;
      if (err?.name === "AbortError") {
        this.logger.error(`AI Service generation timed out after ${timeoutMs}ms`);
        throw new GatewayTimeoutException("The AI service did not answer in time");
      }
      this.logger.error(`AI Service generation unreachable: ${err?.message ?? err}`);
      throw new BadGatewayException("The AI service could not generate the case");
    } finally {
      clearTimeout(timeoutHandle);
    }
  }

  async queryRetrieval(payload: {
    query: string;
    course_id: string;
    material_ids?: string[];
    top_k?: number;
    include_rag_context?: boolean;
  }): Promise<{
    chunks: Array<{
      chunk_id: string;
      text: string;
      similarity: number;
      material_id: string;
      chunk_index: number;
      page_number?: number;
    }>;
    rag_context: string | null;
    total_chunks: number;
  }> {
    const url = `${this.baseUrl}/internal/v1/retrieval/query`;
    this.logger.log(`Invoking AI Service retrieval: ${url} for course ${payload.course_id}`);

    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Internal-API-Key": this.apiKey,
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errText = await response.text();
      this.logger.error(`AI Service retrieval failed (${response.status}): ${errText}`);
      throw new Error(`AI Service retrieval error (${response.status}): ${errText}`);
    }

    return response.json();
  }

  private isChallengePolicyRejection(status: number, errText: string): boolean {
    if (status < 500 || status >= 600 || !errText) return false;
    try {
      const parsed = JSON.parse(errText);
      const code = parsed?.detail?.code ?? parsed?.code;
      return code === "CHALLENGE_OUTPUT_REJECTED";
    } catch {
      return errText.includes("CHALLENGE_OUTPUT_REJECTED");
    }
  }

  private validateChallengeResponse(data: any, expectedRound: number): GenerateChallengeResult {
    if (
      !data ||
      typeof data.counter_question !== "string" ||
      data.counter_question.trim().length === 0 ||
      data.round_number !== expectedRound ||
      data.is_final_round !== (expectedRound >= 2)
    ) {
      throw new Error(
        `AI Service non-transient error (invalid challenge response): round=${String(data?.round_number)}, final=${String(data?.is_final_round)}`,
      );
    }
    return {
      counter_question: data.counter_question,
      round_number: data.round_number,
      is_final_round: data.is_final_round,
    };
  }

  async suggestFeedback(
    payload: SuggestFeedbackPayload,
  ): Promise<SuggestFeedbackResult> {
    const url = `${this.baseUrl}/internal/v1/feedback-assist/suggest`;
    this.logger.log(
      `Invoking AI Service feedback assist: ${url} (mode=${payload.learning_mode}, locale=${payload.locale ?? "vi"})`,
    );

    const timeoutMs = this.resolveTimeoutMs("AI_FEEDBACK_SUGGEST_TIMEOUT_MS", 65000);
    const controller = new AbortController();
    const timeoutHandle = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Internal-API-Key": this.apiKey,
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      if (!response.ok) {
        const errText = await response.text();
        this.logger.error(`AI Service feedback suggest failed (${response.status}): ${errText}`);
        if (response.status === 504) {
          throw new GatewayTimeoutException("The AI feedback assistant did not answer in time");
        }
        if (response.status === 422) {
          throw new UnprocessableEntityException({
            statusCode: 422,
            error: "Unprocessable Entity",
            code: "FEEDBACK_ZERO_GRADING_REJECTED",
            message:
              "AI feedback draft did not satisfy Zero-Grading pedagogical policy. Please retry or compose feedback directly.",
          });
        }
        throw new BadGatewayException("The AI feedback assistant is temporarily unavailable");
      }

      const data = (await response.json()) as Partial<SuggestFeedbackResult>;
      if (
        !data ||
        typeof data.suggested_text !== "string" ||
        data.suggested_text.trim().length === 0
      ) {
        throw new BadGatewayException("The AI feedback assistant returned an empty draft");
      }

      return {
        suggested_text: data.suggested_text.trim(),
        model: typeof data.model === "string" && data.model.trim() ? data.model.trim() : "default",
      };
    } catch (err: any) {
      if (err instanceof HttpException) throw err;
      if (err?.name === "AbortError") {
        this.logger.error(`AI Service feedback suggest timed out after ${timeoutMs}ms`);
        throw new GatewayTimeoutException("The AI feedback assistant did not answer in time");
      }
      this.logger.error(`AI Service feedback suggest unreachable: ${err?.message ?? err}`);
      throw new BadGatewayException("The AI feedback assistant is temporarily unavailable");
    } finally {
      clearTimeout(timeoutHandle);
    }
  }

  async generateChallenge(
    payload: GenerateChallengePayload,
  ): Promise<GenerateChallengeResult> {
    const url = `${this.baseUrl}/internal/v1/challenge-support/generate`;
    this.logger.log(
      `Invoking AI Service challenge support: ${url} for session ${payload.session_id} (round ${payload.round_number})`,
    );

    const challengeTimeoutMs = this.resolveTimeoutMs(
      "AI_CHALLENGE_TIMEOUT_MS",
      65000,
      "CHALLENGE_SUPPORT_TIMEOUT_MS",
    );
    const deadlineMs = Date.now() + challengeTimeoutMs;

    const maxRetries = 2; // 1 initial + up to 2 retries = 3 attempts total within single <= 65s deadline
    let attempt = 0;
    let lastError: Error | null = null;

    while (attempt <= maxRetries) {
      const remainingMs = deadlineMs - Date.now();
      if (remainingMs <= 0) {
        this.logger.warn(
          `AI Service challenge support budget (${challengeTimeoutMs}ms) exhausted before attempt ${attempt + 1}`,
        );
        throw new GatewayTimeoutException(
          `AI Service challenge support timed out after ${challengeTimeoutMs}ms`,
        );
      }

      attempt++;
      const controller = new AbortController();
      const timeoutHandle = setTimeout(() => controller.abort(), remainingMs);

      try {
        const response = await fetch(url, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Internal-API-Key": this.apiKey,
          },
          body: JSON.stringify(payload),
          signal: controller.signal,
        });

        if (!response.ok) {
          const status = response.status;
          const errText = await response.text();

          if (status === 504) {
            this.logger.warn(
              `AI Service challenge support returned HTTP 504 (attempt ${attempt}/${maxRetries + 1}): ${errText}`,
            );
            throw new GatewayTimeoutException(
              `AI Service challenge support timed out after ${challengeTimeoutMs}ms`,
            );
          }

          if (this.isChallengePolicyRejection(status, errText)) {
            this.logger.error(
              `AI Service challenge support rejected output by policy (HTTP ${status}): ${errText}`,
            );
            throw new Error(`AI Service non-transient error (${status}): CHALLENGE_OUTPUT_REJECTED`);
          }

          const retryAfter = response.headers?.get("Retry-After");
          if (status === 503 && retryAfter && /^\d+$/.test(retryAfter) && Number(retryAfter) > 0) {
            // A manual retry can start a new request after the provider cooldown.
            this.logger.warn(`Challenge provider cooldown: ${retryAfter}s. Automatic retries skipped.`);
            throw new Error("AI Service non-transient error (503): provider cooldown");
          }

          // 5xx status codes are transient, eligible for retry within remaining monotonic budget
          if (status >= 500 && status < 600) {
            this.logger.warn(
              `AI Service challenge support failed with transient HTTP ${status} (attempt ${attempt}/${maxRetries + 1}): ${errText}`,
            );
            lastError = new Error(`AI Service transient error (${status}): ${errText}`);
            if (attempt <= maxRetries) {
              continue;
            }
          } else {
            // 4xx status codes are client errors, do not retry
            this.logger.error(
              `AI Service challenge support failed with non-transient HTTP ${status}: ${errText}`,
            );
            throw new Error(`AI Service non-transient error (${status}): ${errText}`);
          }
        } else {
          const raw = await response.json();
          const data = this.validateChallengeResponse(raw, payload.round_number);
          this.logger.log(
            `AI Service challenge support succeeded for session ${payload.session_id} (round ${data.round_number})`,
          );
          return data;
        }
      } catch (err: any) {
        if (err instanceof GatewayTimeoutException) {
          throw err;
        }
        if (err?.name === "AbortError") {
          this.logger.warn(
            `AI Service challenge support timed out within ${challengeTimeoutMs}ms budget (attempt ${attempt}/${maxRetries + 1})`,
          );
          throw new GatewayTimeoutException(
            `AI Service challenge support timed out after ${challengeTimeoutMs}ms`,
          );
        } else if (err?.message && err.message.startsWith("AI Service non-transient error")) {
          throw err;
        } else {
          // Network errors (e.g. fetch failed) are transient within remaining monotonic budget
          this.logger.warn(
            `AI Service challenge support network/transient error (attempt ${attempt}/${maxRetries + 1}): ${err?.message}`,
          );
          lastError = err;
          if (attempt <= maxRetries) {
            continue;
          }
        }
      } finally {
        clearTimeout(timeoutHandle);
      }
    }

    this.logger.error(
      `AI Service challenge support exhausted all ${maxRetries + 1} attempts for session ${payload.session_id}`,
    );
    throw new Error(
      `AI Service challenge generation failed after ${maxRetries + 1} attempts: ${lastError?.message}`,
    );
  }
}
