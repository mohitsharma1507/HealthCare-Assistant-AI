import { useEffect, useRef, useState } from "react";
import { io, Socket } from "socket.io-client";
import "./App.css";

const socket: Socket = io("http://localhost:3000");

interface CallResponse {
  message: string;
}

interface TranscriptionResponse {
  success: boolean;
  transcript: string;
  message?: string;
}

interface AudioReceivedResponse {
  success: boolean;
  message: string;
}

interface HealthReport {
  name: string;
  mainConcern: string;
  symptoms: string[];
  duration: string;
  severity: string;
  followUp: string;
  informationCollected: string[];
}

interface AIResponse {
  transcript: string;
  response: string;
  audio: number[] | null;
}

function App() {
  const [connected, setConnected] = useState(false);
  const [callStarted, setCallStarted] = useState(false);
  const [recording, setRecording] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [aiResponse, setAiResponse] = useState("");
  const [aiSpeaking, setAiSpeaking] = useState(false);
  const [healthReport, setHealthReport] = useState<HealthReport | null>(null);
  const [generatingReport, setGeneratingReport] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);

  const audioChunksRef = useRef<Blob[]>([]);

  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    socket.on("connect", () => {
      console.log("Connected to backend");
      setConnected(true);
    });

    socket.on("disconnect", () => {
      console.log("Disconnected from backend");
      setConnected(false);
    });

    socket.on("call-started", (data: CallResponse) => {
      console.log(data.message);
      setCallStarted(true);
    });

    socket.on("call-ended", (data: CallResponse) => {
      console.log(data.message);
      setCallStarted(false);
    });

    socket.on("audio-received", (data: AudioReceivedResponse) => {
      console.log("Backend:", data.message);
    });

    socket.on("transcription-result", (data: TranscriptionResponse) => {
      if (data.success) {
        console.log("User said:", data.transcript);

        setTranscript(data.transcript);
      } else {
        console.error("Transcription error:", data.message);
      }
    });

    socket.on("ai-response", (data: AIResponse) => {
      console.log("User:", data.transcript);
      console.log("AI:", data.response);

      setTranscript(data.transcript);
      setAiResponse(data.response);

      if (!data.audio || data.audio.length === 0) {
        return;
      }

      try {
        if (audioRef.current) {
          audioRef.current.pause();
          audioRef.current.currentTime = 0;
        }

        const audioBytes = new Uint8Array(data.audio);

        const audioBlob = new Blob([audioBytes], {
          type: "audio/wav",
        });

        const audioUrl = URL.createObjectURL(audioBlob);

        const audio = new Audio(audioUrl);

        audioRef.current = audio;

        audio.volume = 1;

        setAiSpeaking(true);

        audio
          .play()
          .then(() => {
            console.log("AI audio started playing");
          })
          .catch((error) => {
            console.error("Audio playback failed:", error);

            setAiSpeaking(false);
          });

        audio.onended = () => {
          setAiSpeaking(false);

          URL.revokeObjectURL(audioUrl);

          audioRef.current = null;
        };
      } catch (error) {
        console.error("Error creating AI audio:", error);

        setAiSpeaking(false);
      }
    });

    socket.on("health-report", (data: HealthReport) => {
      console.log("Health Report:", data);

      setHealthReport(data);
      setGeneratingReport(false);
    });

    return () => {
      socket.off("connect");
      socket.off("disconnect");
      socket.off("call-started");
      socket.off("call-ended");
      socket.off("audio-received");
      socket.off("transcription-result");
      socket.off("ai-response");
      socket.off("health-report");

      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  const startCall = () => {
    setTranscript("");
    setAiResponse("");
    setHealthReport(null);

    socket.emit("start-call");
  };

  const endCall = () => {
    if (recording) {
      stopRecording();
    }

    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
      setAiSpeaking(false);
    }

    setGeneratingReport(true);

    socket.emit("end-call");
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
      });

      const mediaRecorder = new MediaRecorder(stream);

      mediaRecorderRef.current = mediaRecorder;

      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, {
          type: "audio/webm",
        });

        console.log("Audio recorded:", audioBlob);

        console.log("Audio size:", audioBlob.size);

        socket.emit("user-audio", audioBlob, "audio/webm");

        stream.getTracks().forEach((track) => track.stop());
      };

      mediaRecorder.start();

      setRecording(true);

      console.log("Recording started");
    } catch (error) {
      console.error("Error accessing microphone:", error);

      alert("Error accessing microphone. Please check your browser settings.");
    }
  };

  const stopRecording = () => {
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      mediaRecorderRef.current.stop();

      setRecording(false);

      console.log("Recording stopped");
    }
  };

  return (
    <div className="app">
      <div className="app-container">
        {/* HEADER */}

        <header className="header">
          <div className="brand">
            <div className="brand-icon">🩺</div>

            <div>
              <h1>HealthVoice AI</h1>

              <p>AI Health Screening Assistant</p>
            </div>
          </div>

          <div
            className={`connection ${connected ? "connected" : "disconnected"}`}
          >
            <span className="status-dot"></span>

            {connected ? "Connected" : "Disconnected"}
          </div>
        </header>

        {/* MAIN */}

        <main>
          {!callStarted ? (
            <section className="welcome-card">
              <div className="welcome-icon">🎙️</div>

              <h2>Your AI Health Assistant</h2>

              <p>
                Start a private voice conversation with your AI health screening
                assistant.
              </p>

              <button className="start-call-btn" onClick={startCall}>
                <span>📞</span>
                Start Health Screening
              </button>

              <div className="privacy-note">
                🔒 Your conversation is processed securely
              </div>
            </section>
          ) : (
            <>
              {/* CALL STATUS */}

              <section className="call-status">
                <div className="status-item">
                  <span className="status-dot green"></span>
                  Call Active
                </div>

                <div
                  className={`status-item ${
                    recording ? "recording-status" : ""
                  }`}
                >
                  <span
                    className={`status-dot ${recording ? "red" : "green"}`}
                  ></span>

                  {recording ? "Recording" : "Microphone Ready"}
                </div>

                {aiSpeaking && (
                  <div className="status-item ai-speaking">
                    <span className="sound-wave">🔊</span>
                    AI Speaking
                  </div>
                )}
              </section>

              {/* AI CARD */}

              <section className="ai-card">
                <div className="ai-avatar">🤖</div>

                <div className="ai-content">
                  <div className="message-header">
                    <strong>AI Health Assistant</strong>

                    {aiSpeaking && (
                      <span className="speaking-badge">Speaking...</span>
                    )}
                  </div>

                  <p>
                    {aiResponse ||
                      "I'm ready to help you. Let's begin your health screening."}
                  </p>
                </div>
              </section>

              {/* USER MESSAGE */}

              {transcript && (
                <section className="user-card">
                  <div className="user-avatar">👤</div>

                  <div className="user-content">
                    <strong>You</strong>

                    <p>{transcript}</p>
                  </div>
                </section>
              )}

              {/* CONTROLS */}

              <section className="controls">
                {!recording ? (
                  <button className="voice-btn" onClick={startRecording}>
                    <span className="mic-icon">🎙️</span>

                    <span>Start Speaking</span>
                  </button>
                ) : (
                  <button
                    className="voice-btn recording"
                    onClick={stopRecording}
                  >
                    <span className="mic-icon pulse">⏹️</span>

                    <span>Stop Recording</span>
                  </button>
                )}

                <button className="end-call-btn" onClick={endCall}>
                  End Call
                </button>
              </section>
            </>
          )}

          {/* REPORT */}

          {generatingReport && (
            <section className="report-loading">
              <div className="loader"></div>

              <h3>Generating your health report...</h3>

              <p>Analyzing your conversation</p>
            </section>
          )}

          {healthReport && (
            <section className="report-card">
              <div className="report-header">
                <div className="report-icon">🩺</div>

                <div>
                  <h2>Health Screening Report</h2>

                  <p>AI-generated screening summary</p>
                </div>
              </div>

              <div className="report-grid">
                <div className="report-item">
                  <span>Name</span>
                  <strong>{healthReport.name}</strong>
                </div>

                <div className="report-item">
                  <span>Main Concern</span>
                  <strong>{healthReport.mainConcern}</strong>
                </div>

                <div className="report-item">
                  <span>Duration</span>
                  <strong>{healthReport.duration}</strong>
                </div>

                <div className="report-item">
                  <span>Severity</span>
                  <strong>{healthReport.severity}</strong>
                </div>
              </div>

              <div className="report-section">
                <h3>Symptoms</h3>

                {healthReport.symptoms.length > 0 ? (
                  <ul>
                    {healthReport.symptoms.map((symptom, index) => (
                      <li key={index}>{symptom}</li>
                    ))}
                  </ul>
                ) : (
                  <p>Not provided</p>
                )}
              </div>

              <div className="report-section">
                <h3>Follow-up</h3>

                <p>{healthReport.followUp}</p>
              </div>

              <div className="medical-note">
                ⚠️ This is an AI-generated screening summary and is not a
                medical diagnosis.
              </div>
            </section>
          )}
        </main>

        <footer>HealthVoice AI • AI-powered health screening</footer>
      </div>
    </div>
  );
}

export default App;
