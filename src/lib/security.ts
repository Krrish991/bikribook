import { z } from "zod";

export const SECURITY_QUESTIONS = [
  "What was the name of your first school?",
  "What is your native town?",
  "What was your childhood nickname?",
  "What was the name of your first pet?",
  "Who was your favourite teacher?",
] as const;

/** Trim, lowercase and collapse inner spaces so "  My  School " === "my school". */
export function normalizeAnswer(answer: string): string {
  return answer.trim().toLowerCase().replace(/\s+/g, " ");
}

/** Deterministic decoy question for unknown emails, so the page never reveals whether an account exists. */
export function fakeQuestionFor(email: string): string {
  let h = 0;
  for (const c of email.trim().toLowerCase()) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return SECURITY_QUESTIONS[h % SECURITY_QUESTIONS.length]!;
}

const text = (label: string, min: number, max: number) =>
  z.string().trim().min(1, `${label} is required`).min(min, `${label} must be at least ${min} characters`).max(max, `${label} is too long`);

export const emailSchema = z.string().trim().toLowerCase().email("Enter a valid email").max(255);
export const passwordSchema = z.string().min(8, "Password must be at least 8 characters").max(72, "Password is too long")
  .refine((p) => p.trim().length > 0, "Password cannot be only spaces");
export const questionSchema = z.enum(SECURITY_QUESTIONS, { message: "Choose a security question" });

export const profileSchema = z.object({
  ownerName: text("Your name", 1, 100),
  shopName: text("Shop name", 1, 100),
  businessType: text("Type of business", 1, 60),
});

export const securitySchema = z.object({
  question: questionSchema,
  answer: text("Security answer", 3, 100),
});

export const registerSchema = profileSchema.merge(securitySchema).extend({ email: emailSchema, password: passwordSchema });

export const resetSchema = z.object({ email: emailSchema, answer: text("Security answer", 1, 100), password: passwordSchema });

export const GENERIC_RESET_ERROR = "Wrong answer or account not found";
export const MAX_ATTEMPTS = 5;
export const LOCK_MINUTES = 15;
