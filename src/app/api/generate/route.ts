import { NextResponse } from "next/server";

type RequestBody = { idea?: string; mode?: string; format?: string; language?: string; tool?: string; length?: string };

export async function POST(request: Request) {
  const body = await request.json() as RequestBody;
  const idea = body.idea?.trim();
  if (!idea || idea.length > 500) return NextResponse.json({ error: "Enter an idea of up to 500 characters." }, { status: 400 });
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "Gemini is not configured." }, { status: 503 });

  const instructions = `You are FrameForge, an expert short-film and vertical video creative director. Create a production-ready brief based on the user's input. Return ONLY valid JSON with exactly these keys: hook (string), character (string), world (string), scenes (array of objects with beat, time, shot, direction, voice strings), prompt (string), voiceover (string). Include 4 scenes with beats HOOK, BUILD, CLIMAX, ENDING. Respect language ${body.language}, format ${body.format}, duration ${body.length}, target tool ${body.tool}, and module ${body.mode}. For Urdu, write natural Urdu script for hook and voiceover. Prompt must mention aspect ratio, continuity, camera movement, lighting, visual style, and no unwanted text. Keep character and world details concrete and consistent. User idea: ${idea}`;
  try {
    const response = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=" + encodeURIComponent(apiKey), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contents: [{ parts: [{ text: instructions }] }], generationConfig: { responseMimeType: "application/json", temperature: 0.85 } }),
      signal: AbortSignal.timeout(45000),
    });
    if (!response.ok) return NextResponse.json({ error: "Gemini could not generate this brief." }, { status: 502 });
    const payload = await response.json() as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
    const text = payload.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) return NextResponse.json({ error: "Gemini returned an empty brief." }, { status: 502 });
    const output = JSON.parse(text);
    if (typeof output.hook !== "string" || !Array.isArray(output.scenes) || typeof output.prompt !== "string" || typeof output.voiceover !== "string") return NextResponse.json({ error: "Gemini returned an incomplete brief." }, { status: 502 });
    return NextResponse.json(output);
  } catch {
    return NextResponse.json({ error: "Unable to reach Gemini right now." }, { status: 502 });
  }
}
