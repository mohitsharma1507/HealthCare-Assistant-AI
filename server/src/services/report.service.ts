import Groq from "groq-sdk";
import dotenv from "dotenv";

dotenv.config();

const apiKey = process.env.GROQ_API_KEY;

if (!apiKey) {
  throw new Error("GROQ_API_KEY is missing");
}

const groq = new Groq({
  apiKey,
});

interface ConversationMessage {
  role: "user" | "assistant";
  content: string;
}

export interface HealthReport {
  name: string;
  mainConcern: string;
  symptoms: string[];
  duration: string;
  severity: string;
  followUp: string;
  informationCollected: string[];
}

export async function generateHealthReport(
  conversation: ConversationMessage[],
): Promise<HealthReport> {
  // Handle very short/incomplete calls safely
  if (conversation.length === 0) {
    return {
      name: "Not Provided",
      mainConcern: "Not provided",
      symptoms: [],
      duration: "Not provided",
      severity: "Not provided",
      followUp:
        "The call ended before enough health information was collected.",
      informationCollected: [],
    };
  }

  const conversationText = conversation
    .map((message) => {
      return `${message.role.toUpperCase()}: ${message.content}`;
    })
    .join("\n");

  const response = await groq.chat.completions.create({
    model: "llama-3.1-8b-instant",

    messages: [
      {
        role: "system",
        content: `
You are generating a structured summary of a basic health screening conversation.

You are NOT diagnosing the user.

Extract only information that was actually mentioned.

If information is missing, use "Not provided".

Return ONLY valid JSON.

Use exactly this structure:

{
  "name":"string",
  "mainConcern": "string",
  "symptoms": ["string"],
  "duration": "string",
  "severity": "string",
  "followUp": "string",
  "informationCollected": ["string"]
}

Rules:
- Do not invent symptoms.
- Do not diagnose diseases.
- If severity was not discussed, return "Not provided".
- If duration was not discussed, return "Not provided".
- If symptoms are not available, return an empty array.
- Mention what additional information would be useful in followUp.
`,
      },

      {
        role: "user",
        content: conversationText,
      },
    ],

    temperature: 0.1,

    max_tokens: 500,

    response_format: {
      type: "json_object",
    },
  });

  const content = response.choices[0]?.message?.content;

  if (!content) {
    throw new Error("Failed to generate health report");
  }

  return JSON.parse(content) as HealthReport;
}
