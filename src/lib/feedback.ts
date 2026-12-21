export const FEEDBACK_CATEGORIES = ["Sugestão", "Problema encontrado", "Elogio", "Outro"] as const;

export type FeedbackCategory = (typeof FEEDBACK_CATEGORIES)[number];

export type FeedbackSubmission = {
  category: FeedbackCategory;
  email: string;
  message: string;
};

export type FeedbackErrorCode =
  "missing_access_key" | "invalid_feedback" | "spam" | "network" | "invalid_response" | "rejected";

export class FeedbackSubmissionError extends Error {
  readonly code: FeedbackErrorCode;

  constructor(code: FeedbackErrorCode) {
    super(code);
    this.name = "FeedbackSubmissionError";
    this.code = code;
  }
}

export function isFeedbackCategory(value: string): value is FeedbackCategory {
  return FEEDBACK_CATEGORIES.some((category) => category === value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export async function submitFeedback(
  feedback: FeedbackSubmission,
  accessKey: string,
  options: { fetcher?: typeof fetch; honeypotFilled?: boolean } = {},
): Promise<void> {
  const key = accessKey.trim();
  if (!key) throw new FeedbackSubmissionError("missing_access_key");
  if (!isFeedbackCategory(feedback.category) || !feedback.message.trim()) {
    throw new FeedbackSubmissionError("invalid_feedback");
  }
  if (options.honeypotFilled) throw new FeedbackSubmissionError("spam");

  const fetcher = options.fetcher ?? fetch;
  let response: Response;

  try {
    response = await fetcher("https://api.web3forms.com/submit", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        access_key: key,
        subject: "Novo feedback do ForYou",
        category: feedback.category,
        replyto: feedback.email.trim() || undefined,
        message: feedback.message.trim(),
        botcheck: false,
      }),
    });
  } catch {
    throw new FeedbackSubmissionError("network");
  }

  let result: unknown;
  try {
    result = await response.json();
  } catch {
    throw new FeedbackSubmissionError("invalid_response");
  }

  if (!response.ok || !isRecord(result) || result["success"] !== true) {
    throw new FeedbackSubmissionError("rejected");
  }
}
