
const SUPABASE_URL = "https://vnayksmjrcodyzcyjaxw.supabase.co";

const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_Yt3UmBJUWxzVZK4czj8DxQ_cRqgshb7";

const GEMINI_URL =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent";

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

export default async function handler(request) {
  if (request.method !== "POST") {
    return Response.json(
      { error: "Method not allowed." },
      { status: 405 }
    );
  }

  try {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return Response.json(
        { error: "AI engine is not configured." },
        { status: 500 }
      );
    }

    // Verify signed-in user
    const authorization = request.headers.get("Authorization") || "";
    const token = authorization.replace(/^Bearer\s+/i, "");

    if (!token) {
      return Response.json(
        { error: "Please sign in first." },
        { status: 401 }
      );
    }

    const authResponse = await fetch(
      `${SUPABASE_URL}/auth/v1/user`,
      {
        headers: {
          apikey: SUPABASE_PUBLISHABLE_KEY,
          Authorization: `Bearer ${token}`
        },
        signal: AbortSignal.timeout(8000)
      }
    );

    if (!authResponse.ok) {
      return Response.json(
        { error: "Your session is invalid. Please sign in again." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const messages = body.messages;
    const mode = body.mode === "code" ? "code" : "chat";

    if (
      !Array.isArray(messages) ||
      messages.length === 0 ||
      messages.length > 20
    ) {
      return Response.json(
        { error: "Invalid conversation. Send up to 20 messages." },
        { status: 400 }
      );
    }

    const contents = messages.map(message => {
      if (
        !["user", "model"].includes(message.role) ||
        typeof message.text !== "string" ||
        message.text.length > 10000
      ) {
        throw new Error("Invalid message format.");
      }

      return {
        role: message.role,
        parts: [{ text: message.text }]
      };
    });

    const personality = mode === "code"
      ? "You are AY PRIME GPT, an expert programming assistant. Generate, debug, explain and improve code. Give complete, practical solutions. When creating projects, explain files and setup steps clearly."
      : "You are AY PRIME GPT, a premium professional AI assistant. Be intelligent, helpful, conversational, accurate and friendly. Explain difficult topics clearly and solve problems step by step.";

    const payload = {
      systemInstruction: {
        parts: [{ text: personality }]
      },
      contents,
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 4096
      }
    };

    let geminiResponse;
    let result;

    // Retry temporary Gemini failures
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        geminiResponse = await fetch(GEMINI_URL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": apiKey
          },
          body: JSON.stringify(payload),
          signal: AbortSignal.timeout(12000)
        });

        result = await geminiResponse.json();

        if (geminiResponse.ok) {
          break;
        }

        const retryable = [429, 500, 502, 503, 504]
          .includes(geminiResponse.status);

        if (!retryable || attempt === 2) {
          console.error("Gemini API error:", result);

          return Response.json(
            {
              error: retryable
                ? "Gemini is temporarily busy. Please try again shortly."
                : result.error?.message || "AI service request failed."
            },
            { status: 502 }
          );
        }

      } catch (error) {
        if (attempt === 2) {
          throw error;
        }
      }

      await sleep(1000);
    }

    const answer = result?.candidates?.[0]?.content?.parts
      ?.map(part => part.text || "")
      .join("");

    if (!answer) {
      return Response.json(
        { error: "The AI returned an empty response. Please try again." },
        { status: 502 }
      );
    }

    return Response.json({ answer });

  } catch (error) {
    console.error("Chat function error:", error);

    return Response.json(
      {
        error: "The AI connection failed. Please try again."
      },
      { status: 500 }
    );
  }
}
