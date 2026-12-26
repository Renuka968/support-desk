import { readFile } from "fs/promises";

export async function suggestReply(title: string, body: string): Promise<string> {
  const faq = await readFile("faq.md", "utf8");
  const baseUrl = process.env.LLM_BASE_URL;
  const apiKey = process.env.LLM_API_KEY;
  const model = process.env.LLM_MODEL;
  if (!baseUrl || !apiKey || !model) {
    throw new Error("Set LLM_BASE_URL, LLM_API_KEY, and LLM_MODEL");
  }
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(`${baseUrl}/models/${model}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
        body: JSON.stringify({
          system_instruction: {
            parts: [{
              text: `You are a support assistant. The user can ask about any topic.
For each ticket, give:
1. A short explanation of the problem
2. Steps to follow
3. Advice and things to be careful about
Use simple language. If details are missing, ask for them.
If you are unsure, say so. Do not invent facts.
For medical, legal, money or safety problems, tell the user to contact a qualified person or emergency service.
Use this FAQ when it is relevant:
${faq}`,
            }],
          },
          contents: [{
            parts: [{ text: `${title}\n\n${body}` }],
          }],
        }),
      });
      if (!res.ok) {
        const details = await res.text();
        if ((res.status === 429 || res.status === 503) && attempt < 2) {
          await new Promise((resolve) => setTimeout(resolve, 1000 * 2 ** attempt));
          continue;
        }
        throw new Error(`LLM request failed: ${res.status} ${details}`);
      }
      const data = await res.json();
      return data.candidates[0].content.parts[0].text;
    } catch (error) {
      if (error instanceof TypeError && attempt < 2) {
        await new Promise((resolve) => setTimeout(resolve, 1000 * 2 ** attempt));
        continue;
      }
      throw error;
    }
  }
  throw new Error("LLM request failed after retries");
}
