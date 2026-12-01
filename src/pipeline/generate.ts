import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import type { Candidate } from "./types";

/** Shape requested from the model (kept simple for structured outputs). */
const ModelOutput = z.object({
  suitable: z.boolean(),
  title: z.string(),
  body: z.string(),
  takeaway: z.string(),
  questions: z.array(
    z.object({
      prompt: z.string(),
      options: z.array(z.string()),
      correct_index: z.number().int(),
      explanation: z.string(),
    }),
  ),
  source_url: z.string(),
});

const wordCount = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

/** Our own, stricter validation of a usable card. */
const GeneratedCard = z.object({
  title: z.string().trim().min(3).max(100),
  body: z
    .string()
    .trim()
    .refine((b) => wordCount(b) >= 40 && wordCount(b) <= 175, "body must be ~40–150 words"),
  takeaway: z.string().trim().min(10).max(240),
  questions: z
    .array(
      z
        .object({
          prompt: z.string().trim().min(5).max(300),
          options: z.array(z.string().trim().min(1).max(160)).length(4),
          correct_index: z.number().int().min(0).max(3),
          explanation: z.string().trim().min(5).max(500),
        })
        .refine(
          (q) => new Set(q.options.map((o) => o.toLowerCase())).size === 4,
          "options must be distinct",
        ),
    )
    .length(2),
});

export type GeneratedCard = z.infer<typeof GeneratedCard>;

export type GenerateResult =
  | { ok: true; card: GeneratedCard }
  | { ok: false; reason: string; retryable: boolean };

function languageName(code: string) {
  try {
    return new Intl.DisplayNames(["en"], { type: "language" }).of(code) ?? code;
  } catch {
    return code;
  }
}

function systemPrompt(language: string) {
  return `You write short learning cards for a personal micro-learning app. The reader gets five cards a day and reads each one in under a minute, so every card should be clear, interesting and self-contained.

You will receive one source text. Write one card based on it.

Accuracy rules (most important):
- Use ONLY facts stated in the source text. Do not add facts, numbers, dates or names from your own knowledge, even if you are confident they are true.
- If the source is not suitable for a good card (a list, a stub, a disambiguation page, mostly tables, nothing interesting and self-contained, or clearly unrelated to the given topic), set "suitable" to false and leave the other text fields empty.

Card format:
- title: catchy but accurate, at most 70 characters.
- body: 80–150 words of plain text, no markdown, no bullet points. Use 1–3 short paragraphs separated by a blank line. Lead with the most surprising or useful idea. Explain it so a curious non-expert understands it.
- takeaway: one sentence, at most 25 words, with the single thing worth remembering.
- questions: exactly 2 multiple-choice questions. Each must be answerable from the card body alone (the reader never sees the source). Give exactly 4 options with one correct answer; wrong options should be plausible, but the body must clearly rule them out. Use "correct_index" (0–3) for the correct option. The explanation is 1–2 sentences on why the answer is right.
- source_url: copy the URL given with the source exactly.

Write title, body, takeaway, questions, options and explanations in ${languageName(language)}.`;
}

let client: Anthropic | undefined;
function getClient() {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error("ANTHROPIC_API_KEY is not set");
  }
  client ??= new Anthropic();
  return client;
}

/** Randomise option order so the correct answer isn't always in the same slot. */
function shuffleOptions(card: GeneratedCard): GeneratedCard {
  return {
    ...card,
    questions: card.questions.map((q) => {
      const order = [0, 1, 2, 3];
      for (let i = order.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [order[i], order[j]] = [order[j], order[i]];
      }
      return {
        ...q,
        options: order.map((i) => q.options[i]),
        correct_index: order.indexOf(q.correct_index),
      };
    }),
  };
}

export async function generateCard(
  candidate: Candidate,
  opts: { topic: string; language: string; model: string },
): Promise<GenerateResult> {
  let response;
  try {
    response = await getClient().messages.parse({
      model: opts.model,
      max_tokens: 8000,
      system: systemPrompt(opts.language),
      output_config: { effort: "low", format: zodOutputFormat(ModelOutput) },
      messages: [
        {
          role: "user",
          content: `Topic: ${opts.topic}\nSource title: ${candidate.title}\nSource URL: ${candidate.url}\n\n<source>\n${candidate.text}\n</source>`,
        },
      ],
    });
  } catch (err) {
    if (err instanceof Anthropic.AuthenticationError || err instanceof Anthropic.PermissionDeniedError) {
      throw err; // configuration problem: abort the whole run
    }
    if (err instanceof Anthropic.BadRequestError || err instanceof Anthropic.NotFoundError) {
      // e.g. unknown CLAUDE_MODEL: retrying won't help, and every card will fail the same way
      throw err;
    }
    if (err instanceof Anthropic.APIError) {
      return { ok: false, reason: `API error ${err.status}: ${err.message}`, retryable: true };
    }
    return { ok: false, reason: `request failed: ${String(err)}`, retryable: true };
  }

  if (response.stop_reason === "refusal") {
    return { ok: false, reason: "model declined this source", retryable: false };
  }
  if (response.stop_reason === "max_tokens") {
    return { ok: false, reason: "output hit max_tokens", retryable: true };
  }
  const out = response.parsed_output;
  if (!out) return { ok: false, reason: "no parseable output", retryable: true };
  if (!out.suitable) return { ok: false, reason: "source judged unsuitable", retryable: false };

  const checked = GeneratedCard.safeParse(out);
  if (!checked.success) {
    const issue = checked.error.issues[0];
    return {
      ok: false,
      reason: `validation: ${issue.path.join(".")} ${issue.message}`,
      retryable: true,
    };
  }
  return { ok: true, card: shuffleOptions(checked.data) };
}
