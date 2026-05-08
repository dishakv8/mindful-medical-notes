// Ambient Scribe edge function: takes audio (base64) -> SOAP notes + patient summary
import "https://deno.land/x/xhr@0.1.0/mod.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const SYSTEM_PROMPT = `You are a clinical documentation assistant. You will receive an audio recording of a doctor-patient conversation.

Produce a JSON object via the provided tool with two outputs:

1. SOAP note (clinically precise, structured):
   - subjective: patient's reported symptoms, history, concerns (in clinical language)
   - objective: vital signs, exam findings, measurable observations from the conversation
   - assessment: differential diagnosis / clinical impression
   - plan: medications, tests, follow-up, patient instructions

2. Patient summary (5th-grade reading level, warm, reassuring):
   - what_happened: a 2-3 sentence plain-language explanation of the visit
   - what_it_means: explain the diagnosis simply, no jargon
   - what_to_do: numbered list of clear next steps for the patient
   - when_to_worry: red-flag symptoms that should prompt them to call back

Also extract:
   - chief_complaint: one short phrase
   - transcript: a clean, speaker-labeled transcript ("Doctor:" / "Patient:")

If audio is unclear or contains no clinical content, fill fields with "Not enough information" rather than inventing.`;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { audioBase64, mimeType } = await req.json();
    if (!audioBase64) throw new Error("audioBase64 is required");

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          {
            role: "user",
            content: [
              { type: "text", text: "Process this clinical encounter audio." },
              {
                type: "input_audio",
                input_audio: { data: audioBase64, format: (mimeType || "audio/webm").includes("wav") ? "wav" : "mp3" },
              },
            ],
          },
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "submit_clinical_note",
              description: "Submit the SOAP note and patient summary",
              parameters: {
                type: "object",
                properties: {
                  chief_complaint: { type: "string" },
                  transcript: { type: "string" },
                  soap: {
                    type: "object",
                    properties: {
                      subjective: { type: "string" },
                      objective: { type: "string" },
                      assessment: { type: "string" },
                      plan: { type: "string" },
                    },
                    required: ["subjective", "objective", "assessment", "plan"],
                    additionalProperties: false,
                  },
                  patient_summary: {
                    type: "object",
                    properties: {
                      what_happened: { type: "string" },
                      what_it_means: { type: "string" },
                      what_to_do: { type: "array", items: { type: "string" } },
                      when_to_worry: { type: "array", items: { type: "string" } },
                    },
                    required: ["what_happened", "what_it_means", "what_to_do", "when_to_worry"],
                    additionalProperties: false,
                  },
                },
                required: ["chief_complaint", "transcript", "soap", "patient_summary"],
                additionalProperties: false,
              },
            },
          },
        ],
        tool_choice: { type: "function", function: { name: "submit_clinical_note" } },
      }),
    });

    if (!response.ok) {
      const t = await response.text();
      console.error("AI gateway error:", response.status, t);
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded. Try again shortly." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted. Add credits in Lovable settings." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      throw new Error(`AI gateway ${response.status}`);
    }

    const data = await response.json();
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
    if (!toolCall) throw new Error("No structured output returned");
    const result = JSON.parse(toolCall.function.arguments);

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("scribe error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
