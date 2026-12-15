import Anthropic from "@anthropic-ai/sdk";
import OpenAI from "openai";
import type { GeneratedSong } from "@/lib/types";

const SYSTEM_PROMPT = `You are a music expert creating playlists for a power hour drinking game.
A power hour plays 60 different songs, each for exactly 60 seconds.

When the user describes what kind of music they want, respond with a JSON array of exactly 75 song objects. Each object must have:
- "title": the exact song title as it appears on Spotify
- "artist": the main artist name as it appears on Spotify
- "startTimestamp": the number of seconds into the song where the most iconic, recognizable, or energetic part begins (usually the chorus or main hook)

Pick songs that are well-known and definitely available on Spotify. Use exact official song titles (no parenthetical remix/remaster notes unless that's the only version). Vary your selections — don't repeat artists unless the prompt specifically calls for it. Order the songs to create a good flow for a party.

We ask for 75 so we have a buffer — some may not be found on Spotify.

Respond ONLY with the JSON array, no other text.`;

async function generateWithOpenAI(prompt: string): Promise<string> {
  const openai = new OpenAI();
  const completion = await openai.chat.completions.create({
    model: "gpt-4o",
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: prompt },
    ],
    temperature: 0.9,
    response_format: { type: "json_object" },
  });

  const text = completion.choices[0]?.message?.content;
  if (!text) throw new Error("No response from OpenAI");
  return text;
}

async function generateWithClaude(prompt: string): Promise<string> {
  const anthropic = new Anthropic();
  const message = await anthropic.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 4096,
    system: SYSTEM_PROMPT,
    messages: [{ role: "user", content: prompt }],
  });

  const textBlock = message.content.find((block) => block.type === "text");
  if (!textBlock || textBlock.type !== "text") {
    throw new Error("No response from Claude");
  }
  return textBlock.text;
}

export async function POST(request: Request) {
  const { prompt } = await request.json();

  if (!prompt || typeof prompt !== "string") {
    return Response.json({ error: "Prompt is required" }, { status: 400 });
  }

  let text: string;
  try {
    if (process.env.OPENAI_API_KEY) {
      text = await generateWithOpenAI(prompt);
    } else if (process.env.ANTHROPIC_API_KEY) {
      text = await generateWithClaude(prompt);
    } else {
      return Response.json(
        { error: "No AI API key configured. Set OPENAI_API_KEY or ANTHROPIC_API_KEY." },
        { status: 500 }
      );
    }
  } catch (e) {
    return Response.json(
      { error: e instanceof Error ? e.message : "AI generation failed" },
      { status: 500 }
    );
  }

  let songs: GeneratedSong[];
  try {
    const jsonMatch = text.match(/\[[\s\S]*\]/);
    if (!jsonMatch) throw new Error("No JSON array found");
    songs = JSON.parse(jsonMatch[0]);
  } catch {
    return Response.json({ error: "Failed to parse song list" }, { status: 500 });
  }

  if (!Array.isArray(songs) || songs.length < 50) {
    return Response.json(
      { error: `Expected ~60 songs, got ${Array.isArray(songs) ? songs.length : 0}` },
      { status: 500 }
    );
  }

  return Response.json({ songs });
}
