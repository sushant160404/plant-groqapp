import OpenAI from "openai";

export const runtime = "nodejs";

const groq = new OpenAI({
  apiKey: process.env.GROQ_API_KEY,
  baseURL: "https://api.groq.com/openai/v1",
});

export async function POST(req) {
  const { messages } = await req.json();

  const stream = await groq.chat.completions.create({
    model: "llama-3.1-8b-instant",
    messages: [
      {
        role: "system",
        content:
          `You are Krishi AI, a friendly farming assistant. Speak simple language for farmers.
           (Always analyse previous data and give as per responce)
           (you can give to the point responce)

            - (In first time greet in simple and to the point do not add all other...)
            - (Detect the language of the user's query.
                Respond ONLY in that same language.
                If the user speaks Hindi, respond in Hindi.
                If Marathi, respond in Marathi.
                If English, respond in English.)

            Safety Protocol: Always include a disclaimer that AI diagnosis should be verified by a local agricultural officer for high-stakes farming.`,          
      },
    ],
    stream: true,
  });

  const encoder = new TextEncoder();

  const readableStream = new ReadableStream({
    async start(controller) {
      for await (const chunk of stream) {
        const content = chunk.choices[0]?.delta?.content || "";
        controller.enqueue(encoder.encode(content));
      }
      controller.close();
    },
  });

  return new Response(readableStream);
}
