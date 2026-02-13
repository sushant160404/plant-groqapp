"use client";

import { useState, useRef } from "react";

export default function Home() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [recording, setRecording] = useState(false);

  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const fileInputRef = useRef(null);

  // Send text message
  const sendMessage = async (text) => {
    if (!text.trim()) return;

    const newMessages = [...messages, { role: "user", content: text }];
    setMessages(newMessages);
    setInput("");
    setLoading(true);

    const res = await fetch("/api/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: newMessages }),
    });

    const reader = res.body.getReader();
    const decoder = new TextDecoder();

    let aiMessage = { role: "assistant", content: "" };
    setMessages((prev) => [...prev, aiMessage]);

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      aiMessage.content += decoder.decode(value);
      setMessages((prev) => {
        const updated = [...prev];
        updated[updated.length - 1] = { ...aiMessage };
        return updated;
      });
    }

    setLoading(false);
  };

  // Speech to text
  const startRecording = async () => {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const mediaRecorder = new MediaRecorder(stream);

    mediaRecorderRef.current = mediaRecorder;
    audioChunksRef.current = [];

    mediaRecorder.ondataavailable = (e) =>
      audioChunksRef.current.push(e.data);

    mediaRecorder.onstop = async () => {
      const blob = new Blob(audioChunksRef.current, {
        type: "audio/webm",
      });

      const fd = new FormData();
      fd.append("file", blob);

      const res = await fetch("/api/transcribe", {
        method: "POST",
        body: fd,
      });

      const data = await res.json();
      if (data.text) sendMessage(data.text);
    };

    mediaRecorder.start();
    setRecording(true);
  };

  const stopRecording = () => {
    mediaRecorderRef.current.stop();
    setRecording(false);
  };

  // Image upload
  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const imageURL = URL.createObjectURL(file);
    setMessages((prev) => [...prev, { role: "user", image: imageURL }]);

    const fd = new FormData();
    fd.append("file", file);

    const res = await fetch("/api/analyze", {
      method: "POST",
      body: fd,
    });

    const data = await res.json();
    setMessages((prev) => [
      ...prev,
      { role: "assistant", content: data.reply },
    ]);
  };

  return (
    <div style={styles.container}>
      <div style={styles.header}>🌾 Krishi AI</div>

      <div style={styles.chat}>
        {messages.map((msg, i) => (
          <div key={i}>
            {msg.content && (
              <div
                style={
                  msg.role === "user"
                    ? styles.user
                    : styles.assistant
                }
              >
                {msg.content}
              </div>
            )}
            {msg.image && (
              <img
                src={msg.image}
                style={{ maxWidth: "200px", borderRadius: 10 }}
              />
            )}
          </div>
        ))}
        {loading && <div style={styles.typing}>🌱 Thinking...</div>}
      </div>

      <div style={styles.inputArea}>
        <button onClick={() => fileInputRef.current.click()}>
          📎
        </button>

        <input
          type="file"
          hidden
          ref={fileInputRef}
          onChange={handleImageUpload}
          accept="image/*"
        />

        <button onClick={recording ? stopRecording : startRecording}>
          {recording ? "⏹" : "🎤"}
        </button>

        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about crops..."
          style={styles.input}
        />

        <button onClick={() => sendMessage(input)}>➤</button>
      </div>
    </div>
  );
}

const styles = {
  container: {
    height: "100vh",
    display: "flex",
    flexDirection: "column",
    background:
      "linear-gradient(to bottom right, #e8f5e9, #c8e6c9)",
  },
  header: {
    padding: 15,
    textAlign: "center",
    fontWeight: "bold",
    backgroundColor: "#a5d6a7",
  },
  chat: {
    flex: 1,
    overflowY: "auto",
    padding: 20,
  },
  user: {
    background: "#2e7d32",
    color: "white",
    padding: 10,
    borderRadius: 15,
    marginBottom: 10,
    maxWidth: "70%",
    alignSelf: "flex-end",
  },
  assistant: {
    color: "black",
    background: "white",
    padding: 10,
    borderRadius: 15,
    marginBottom: 10,
    maxWidth: "70%",
  },
  inputArea: {
    display: "flex",
    padding: 10,
    background: "#a5d6a7",
  },
  input: {
    flex: 1,
    margin: "0 10px",
    padding: 8,
    borderRadius: 20,
    border: "none",
  },
  typing: {
    fontStyle: "italic",
  },
};
