import OpenAI from "openai";

let client: OpenAI | null | undefined;

/** Lazily constructs the OpenAI client. Returns null if no API key is
 *  configured instead of throwing, so importing this module never crashes
 *  the app when OpenAI isn't configured (e.g. Demo Mode). */
export function getOpenAIClient(): OpenAI | null {
  if (client !== undefined) return client;

  const apiKey = process.env.OPENAI_API_KEY;
  client = apiKey ? new OpenAI({ apiKey }) : null;
  return client;
}