import OpenAI from "openai";
import fs from "fs";
import path from "path";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

const groq = new OpenAI({
  apiKey: process.env.GROQ_API_KEY,
  baseURL: "https://api.groq.com/openai/v1",
});

export async function POST(req) {
  try {
    const formData = await req.formData();
    const file = formData.get("file");

    if (!file) {
      return NextResponse.json(
        { error: "No audio file provided" },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const tempPath = path.join("/tmp", `audio-${Date.now()}.webm`);
    fs.writeFileSync(tempPath, buffer);

    const transcription = await groq.audio.transcriptions.create({
      file: fs.createReadStream(tempPath),
      model: "whisper-large-v3", // ✅ Stable Groq Whisper model
      response_format: "json",
    });

    fs.unlinkSync(tempPath);

    return NextResponse.json({
      text: transcription.text,
    });
  } catch (error) {
    console.error("Transcription Error:", error);
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}
