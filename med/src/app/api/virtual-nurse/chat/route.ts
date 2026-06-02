import { NextResponse } from "next/server";
import { interactiveConsultation } from "@/ai/flows/interactive-consultation";
import { textToSpeech } from "@/ai/flows/text-to-speech";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const message: string | undefined = body?.message;

    if (!message || typeof message !== "string") {
      return NextResponse.json({ error: "message is required" }, { status: 400 });
    }

    const consult = await interactiveConsultation({ symptoms: message });

    const textSections = [consult.warning, consult.treatmentSuggestions]
      .filter(Boolean)
      .join("\n\n");

    const cleanString = textSections.replace(/\*\*(.*?)\*\*/g, "$1");
    const speech = await textToSpeech({ text: cleanString });

    return NextResponse.json({ text: consult.treatmentSuggestions, audio: speech.audio });
  } catch (error) {
    console.error("virtual nurse chat failed", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Virtual nurse is unavailable at the moment.",
      },
      { status: 500 },
    );
  }
}
