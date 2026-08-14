import dotenv from "dotenv";

dotenv.config();

export async function generateSpeech(text: string): Promise<Buffer> {
  const apiKey = process.env.SARVAM_API_KEY as string;

  if (!apiKey) {
    throw new Error("SARVAM_API_KEY is missing");
  }

  const response = await fetch("https://api.sarvam.ai/text-to-speech", {
    method: "POST",

    headers: {
      "Content-Type": "application/json",
      "api-subscription-key": apiKey,
    },

    body: JSON.stringify({
      text,
      target_language_code: "en-IN",
      model: "bulbul:v3",
      speaker: "shubh",
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();

    throw new Error(`Sarvam TTS failed: ${response.status} ${errorText}`);
  }

  const data = await response.json();

  if (!data.audios?.length) {
    throw new Error("Sarvam TTS returned no audio");
  }

  return Buffer.from(data.audios[0], "base64");
}
