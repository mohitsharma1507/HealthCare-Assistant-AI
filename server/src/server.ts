import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { createServer } from "http";
import { Server } from "socket.io";
import { transcribeAudio } from "./services/stt.service";
import { generateAIResponse } from "./services/llm.service";
import { generateSpeech } from "./services/tts.service";
import { generateHealthReport } from "./services/report.service";

const conversations = new Map<
  string,
  {
    role: "user" | "assistant";
    content: string;
  }[]
>();

dotenv.config();

const app = express();

const httpServer = createServer(app);

const io = new Server(httpServer, {
  cors: {
    origin: "http://localhost:5173",
    methods: ["GET", "POST"],
  },
});

app.use(cors());
app.use(express.json());

app.get("/api/health", (req, res) => {
  res
    .status(200)
    .json({ success: true, message: "Health Voice Assistant is running" });
});

io.on("connection", (socket) => {
  console.log("A user connected: ", socket.id);
  conversations.set(socket.id, []);

  socket.on("start-call", async () => {
    try {
      console.log("Call started with data: ", socket.id);

      conversations.set(socket.id, []);
      const greeting =
        "Hello! I'm your AI health screening assistant. May I know your name?";

      conversations.get(socket.id)?.push({
        role: "assistant",
        content: greeting,
      });

      const audioBuffer = await generateSpeech(greeting);

      socket.emit("call-started", {
        message: "Call started successfully",
      });
      socket.emit("ai-response", {
        transcript: "",
        response: greeting,
        audio: audioBuffer,
      });

      console.log("Greeting generated and sent");
    } catch (error) {
      console.error("start call error:", error);

      socket.emit("call-started", {
        message: "Call started successfully",
      });

      socket.emit("ai-response", {
        transcript: "",
        response: "Hello! May I know your name?",
        audio: null,
      });
    }
  });

  socket.on("user-audio", async (audioData: Buffer, mimeType: string) => {
    try {
      console.log("Audio received from client");

      console.log("Audio size:", audioData.length);
      console.log("Audio type:", mimeType);

      // 1. Speech to Text
      const transcript = await transcribeAudio(audioData, mimeType);

      console.log("Transcript:", transcript);

      if (!transcript.trim()) {
        socket.emit("transcription-result", {
          success: false,
          transcript: "",
          message: "I couldn't hear that clearly. Please try again.",
        });

        return;
      }

      // 2. Get conversation
      const conversation = conversations.get(socket.id) ?? [];

      // 3. Add user's message
      conversation.push({
        role: "user",
        content: transcript,
      });

      // 4. Generate AI response
      const aiResponse = await generateAIResponse(conversation);

      console.log("AI Response:", aiResponse);

      const audioBuffer = await generateSpeech(aiResponse);
      console.log("TTS audio generated:", audioBuffer.length);

      // 5. Store AI response
      conversation.push({
        role: "assistant",
        content: aiResponse,
      });

      conversations.set(socket.id, conversation);

      // 6. Send transcript + AI response
      socket.emit("ai-response", {
        transcript,
        response: aiResponse,
        audio: audioBuffer,
      });
    } catch (error) {
      console.error("Conversation error:", error);

      socket.emit("ai-response", {
        transcript: "",
        response: "Sorry, something went wrong. Please try again.",
      });
    }
  });

  socket.on("end-call", async () => {
    try {
      console.log("Call ended:", socket.id);

      const conversation = conversations.get(socket.id) ?? [];

      console.log("Generating health report...");

      const report = await generateHealthReport(conversation);

      console.log("Health Report:", report);

      socket.emit("health-report", report);

      socket.emit("call-ended", {
        message: "Call ended successfully",
      });

      conversations.delete(socket.id);
    } catch (error) {
      console.error("Report generation error:", error);

      socket.emit("health-report", {
        name: "Not available",
        mainConcern: "Not available",
        symptoms: [],
        duration: "Not available",
        severity: "Not available",
        followUp: "The report could not be generated completely.",
        informationCollected: [],
      });

      socket.emit("call-ended", {
        message: "Call ended successfully",
      });

      conversations.delete(socket.id);
    }
  });

  socket.on("disconnect", () => {
    console.log("Client disconnected:", socket.id);
  });
});

const PORT = process.env.PORT || 3000;

httpServer.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
