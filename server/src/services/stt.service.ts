import dotenv from "dotenv";
import { SarvamAIClient } from "sarvamai";

dotenv.config();

if (!process.env.SARVAM_API_KEY) {
  throw new Error("SARVAM_API_KEY is missing");
}

const sarvam = new SarvamAIClient({
  apiSubscriptionKey: process.env.SARVAM_API_KEY,
});

export async function transcribeAudio(
  audioBuffer: Buffer,
  mimeType: string,
): Promise<string> {
  const safeMimeType = mimeType.split(";")[0];

  const extension = mimeType.includes("webm")
    ? "webm"
    : mimeType.includes("mp4")
      ? "mp4"
      : mimeType.includes("wav")
        ? "wav"
        : "webm";

  const audioFile = new File(
    [new Uint8Array(audioBuffer)],
    `audio.${extension}`,
    {
      type: safeMimeType,
    },
  );

  const response = await sarvam.speechToText.transcribe({
    file: audioFile,
    model: "saaras:v3",
    mode: "transcribe",
  });

  return response.transcript;
}
