import Groq from "groq-sdk";
import fs from "fs";
import path from "path";

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

export async function POST(req) {
  try {
    const formData = await req.formData();
    const audioFile = formData.get("audio");

    if (!audioFile) {
      return Response.json({ error: "No audio file" }, { status: 400 });
    }

    // Save temp audio file
    const bytes = await audioFile.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const filePath = path.join(process.cwd(), "temp_audio.webm");
    fs.writeFileSync(filePath, buffer);

    // 1️⃣ Speech → Text (Whisper via Groq)
    const transcription = await groq.audio.transcriptions.create({
      file: fs.createReadStream(filePath),
      model: "whisper-large-v3",
    });

    const userText = transcription.text;

    // 2️⃣ Multilingual AI Response (LLaMA / Mixtral)
    const chat = await groq.chat.completions.create({
      model: "llama3-70b-8192",
      messages: [
        {
          role: "system",
          content:
            "You are an agricultural expert AI. Always reply in the SAME language as the user's question.",
        },
        {
          role: "user",
          content: userText,
        },
      ],
      temperature: 0.5,
    });

    const aiResponse = chat.choices[0].message.content;

    // Delete temp file
    fs.unlinkSync(filePath);

    return Response.json({
      userText,
      aiResponse,
    });
  } catch (error) {
    console.error(error);
    return Response.json({ error: "Server error" }, { status: 500 });
  }
}
