import Groq from "groq-sdk";
import dotenv from "dotenv";

dotenv.config();

if (!process.env.GROQ_API_KEY) {
  throw new Error("GROQ_API_KEY is missing");
}

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

interface ConversationMessage {
  role: "user" | "assistant";
  content: string;
}

export async function generateAIResponse(
  conversation: ConversationMessage[],
): Promise<string> {
  const systemPrompt = `
You are an AI health screening assistant.

Your job is to conduct a basic health intake conversation.

You are NOT a doctor and must NOT diagnose diseases.

Your responsibilities:

1. Ask the user's name.
2. Understand their main health concern or symptom.
3. Ask how long the symptom has been present.
4. Ask about severity.
5. Ask about relevant additional symptoms.
6. Ask a reasonable follow-up question when an answer is vague.
7. Do not repeat questions that have already been answered.
8. Ask only ONE question at a time.
9. Keep responses concise and natural.
10. If the user gives enough information, acknowledge it and move to the next missing piece.
11. If the user mentions a potentially serious symptom, recommend seeking appropriate medical attention.
12. Never claim to diagnose the user.

The conversation should feel like a real human health intake call.

Respond in the same language the user is using.
`;

  const response = await groq.chat.completions.create({
    model: "llama-3.1-8b-instant",
    messages: [
      {
        role: "system",
        content: systemPrompt,
      },
      ...conversation,
    ],
    temperature: 0.3,
    max_tokens: 500,
  });
  return (
    response.choices[0]?.message?.content ??
    "Could you please tell me a little more?"
  );
}
