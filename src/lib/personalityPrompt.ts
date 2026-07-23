export type AIPersonality = {
  communicationStyle: number; // 0=Formal … 100=Friendly
  messageLength: number;      // 0=Short … 100=Long
  emojiUsage: number;         // 0=Never … 100=Often
  salesStyle: number;         // 0=Low pressure … 100=High pressure
  urgency: number;            // 0=Relaxed … 100=Urgent
};

export const DEFAULT_PERSONALITY: AIPersonality = {
  communicationStyle: 75,
  messageLength: 50,
  emojiUsage: 25,
  salesStyle: 30,
  urgency: 40,
};

function band(v: number, low: number, high: number) {
  return v < low ? "low" : v < high ? "mid" : "high";
}

export function buildPersonalityInstructions(p: AIPersonality): string {
  const tone = {
    low: "Write in a formal, professional tone. Avoid contractions and casual language.",
    mid: "Write in a warm but professional tone — personable yet businesslike.",
    high: "Write in a friendly, conversational tone. Use contractions and natural language.",
  }[band(p.communicationStyle, 35, 65)];

  const length = {
    low: "Keep the message very brief — 2 to 3 sentences maximum.",
    mid: "Write 2 to 3 short paragraphs. Be concise but complete.",
    high: "Write a detailed message with 3 to 4 paragraphs covering all relevant points.",
  }[band(p.messageLength, 35, 65)];

  const emoji = {
    low: "Do not use any emojis.",
    mid: "You may use 1 emoji at most, only if it feels natural.",
    high: "Use emojis naturally throughout to match the conversational tone.",
  }[band(p.emojiUsage, 25, 60)];

  const sales = {
    low: "Be purely informational — do not push, pressure or use sales language.",
    mid: "Gently suggest next steps without being pushy.",
    high: "Include a clear, confident call to action and create a sense of opportunity.",
  }[band(p.salesStyle, 35, 65)];

  const urgency = {
    low: "Be relaxed about timing — let the client move at their own pace.",
    mid: "Lightly suggest a timeframe without creating pressure.",
    high: "Convey a sense of urgency — mention timing, availability or market conditions.",
  }[band(p.urgency, 35, 65)];

  return `\n\nAI PERSONALITY SETTINGS — apply these strictly:\n- Tone: ${tone}\n- Length: ${length}\n- Emojis: ${emoji}\n- Sales approach: ${sales}\n- Urgency: ${urgency}`;
}
