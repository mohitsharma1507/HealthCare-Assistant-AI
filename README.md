## AI Health Screening Assistant

A real-time AI-powered voice health screening assistant that allows users to communicate naturally with an AI assistant using their voice.

The AI Health Screening Assistant is a full-stack voice-based application designed to simulate an initial health screening conversation. Users start a voice call, speak naturally about their health concerns, and receive an AI-generated voice response. When the call ends, the app generates a structured health screening report — all in real time using Socket.IO.

## Project Overview

The application lets the user:

Start a health screening call
Introduce themselves
Describe their health concern using voice
Answer follow-up questions
Receive AI-generated responses (text + voice)
End the conversation
Get a structured health screening report
✨ Features
🎙️ Voice-Based Interaction

No typing required — users click Start Speaking and talk naturally. The browser records audio using the MediaRecorder API.

🗣️ Speech-to-Text

Recorded audio is sent to the backend and transcribed via a Speech-to-Text service.

User speaks → "I have headache since yesterday"
↓
Speech-to-Text
↓
"I have headache since yesterday"
🤖 AI Health Conversation

The transcribed text is sent to an LLM, which asks relevant follow-up questions while maintaining full conversation context.

Example:

User: I have headache since yesterday.

AI: Sorry to hear that you're experiencing a headache.
Can you tell me more about it? Is it a sharp,
stabbing pain or more of a dull ache?
🔊 AI Voice Response

The AI's text response is converted to speech and streamed back to the frontend.

AI Response → Text-to-Speech → Audio Buffer → Socket.IO → React Frontend → 🔊 Browser Audio

The UI displays an "AI is Speaking..." indicator while audio plays.

👤 User Information Collection

During the conversation, the AI collects:

Name
Main health concern
Symptoms
Duration
Severity
Additional information
🧠 Conversation Memory

The backend maintains conversation state in memory:

json
{ "role": "user", "content": "I have headache since yesterday" }
{ "role": "assistant", "content": "Can you tell me more about the headache?" }
🩺 Health Screening Report

When the call ends, the full conversation is passed to the report generation service, producing a structured summary (name, concern, symptoms, duration, severity, follow-up advice).

## System Architecture

                       ┌─────────────────────┐
                       │        USER         │
                       │      🎙️ Speaks       │
                       └──────────┬──────────┘
                                  │
                                  ▼
                       ┌─────────────────────┐
                       │   React Frontend    │
                       │     TypeScript      │
                       │  MediaRecorder API  │
                       └──────────┬──────────┘
                                  │
                             Socket.IO
                                  │
                                  ▼
                    ┌──────────────────────────┐
                    │     Node.js Backend      │
                    │  Express.js + Socket.IO  │
                    └────────────┬─────────────┘
                                 │
              ┌──────────────────┼──────────────────┐
              ▼                  ▼                  ▼
       ┌─────────────┐   ┌─────────────┐   ┌─────────────┐
       │ Speech-to-  │   │     LLM     │   │ Text-to-    │
       │    Text     │   │     AI      │   │   Speech    │
       └──────┬──────┘   └──────┬──────┘   └──────┬──────┘
              └─────────────────┼──────────────────┘
                                ▼
                       ┌─────────────────────┐
                       │  AI Voice Response  │
                       │         🔊          │
                       └──────────┬──────────┘
                                  ▼
                       ┌─────────────────────┐
                       │      Frontend       │
                       └─────────────────────┘

                     AFTER CALL ENDS
                            │
                            ▼
                 ┌──────────────────────┐
                 │ Conversation History │
                 └──────────┬───────────┘
                            ▼
                 ┌──────────────────────┐
                 │ Health Report Engine │
                 └──────────┬───────────┘
                            ▼
                 ┌──────────────────────┐
                 │ 🩺 Health Screening  │
                 │       Report         │
                 └──────────────────────┘

## Complete Application Flow

Step Description
1 User clicks Start Call → frontend emits start-call → backend creates a new session
2 Backend sends an initial AI greeting (text + audio)
3 User clicks Start Speaking; browser requests mic permission via getUserMedia({ audio: true })
4 User clicks Stop Speaking; audio chunks are combined into a Blob and sent via user-audio
5 Backend transcribes audio using the Speech-to-Text service
6 Transcript is added to conversation context
7 LLM generates the next AI response
8 AI response is converted to speech via TTS
9 Frontend receives audio bytes, builds a Blob, and plays it
10 Cycle repeats for the rest of the conversation
11 User clicks End Call → frontend emits end-call
12 Backend generates and returns the structured health report

Frontend audio playback:

ts
const audioBytes = new Uint8Array(data.audio);
const audioBlob = new Blob([audioBytes.buffer], { type: "audio/wav" });
const audioUrl = URL.createObjectURL(audioBlob);
const audio = new Audio(audioUrl);
audio.play();

## Tech Stack

# Frontend

Technology Purpose
React User interface
TypeScript Type safety
Socket.IO Client Real-time communication
MediaRecorder API Voice recording
HTML5 Audio API AI voice playback
CSS UI styling

# Backend

Technology Purpose
Node.js Runtime
Express.js Backend server
TypeScript Type safety
Socket.IO Real-time communication
dotenv Environment variables
CORS Cross-origin communication
AI / Voice Services
Service Purpose
Sarvam AI Speech-to-Text
Groq AI/LLM response generation
Sarvam AI Text-to-Speech

## Project Structure

Health-voice-ai/
│
├── client/
│ ├── src/
│ │ ├── App.tsx
│ │ ├── main.tsx
│ │ ├── App.css
│ │ └── ...
│ ├── public/
│ ├── package.json
│ ├── tsconfig.json
│ └── vite.config.ts
│
├── server/
│ ├── src/
│ │ ├── services/
│ │ │ ├── stt.service.ts
│ │ │ ├── llm.service.ts
│ │ │ ├── tts.service.ts
│ │ │ └── report.service.ts
│ │ └── server.ts
│ ├── package.json
│ ├── tsconfig.json
│ └── .env
│
├── .gitignore
└── README.md

## Installation

Prerequisites
Node.js installed
npm installed
A modern browser
Required API keys (Sarvam AI, Groq)

### 1. Clone Repository

\`\`\`bash
git clone https://github.com/mohitsharma1507/HealthCare-Assistant-AI.git
cd HealthCare-Assistant-AI
\`\`\`

### 2. Install Backend Dependencies

\`\`\`bash
cd server
npm install
\`\`\`

### 3. Install Frontend Dependencies

\`\`\`bash
cd client
npm install
\`\`\`

## Environment Variables

PORT=3000
SARVAM_API_KEY=your_sarvam_api_key
GROQ_API_KEY=your_groq_api_key

## License

This project is created for educational and demonstration purposes.
