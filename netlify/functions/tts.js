// Netlify Serverless Function Proxy for Krishithon Pro Quiz (Male Marathi Baritone Voice)
// Reads GEMINI_API_KEY securely from Netlify Environment Variables — never exposed to browsers.

const HEADERS = {
  "Content-Type": "application/json",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type"
};

const ALLOWED_VOICES = new Set([
  "Algenib",
  "Charon",
  "Algieba",
  "Alnilam",
  "Orus",
  "Iapetus",
  "Puck"
]);

exports.handler = async (event) => {
  if (event.httpMethod === "OPTIONS") {
    return { statusCode: 204, headers: HEADERS, body: "" };
  }

  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      headers: HEADERS,
      body: JSON.stringify({ error: "Method not allowed" })
    };
  }

  const apiKey = (process.env.GEMINI_API_KEY || "").trim();
  if (!apiKey) {
    return {
      statusCode: 503,
      headers: HEADERS,
      body: JSON.stringify({
        error: "GEMINI_API_KEY is not configured in Netlify Environment Variables"
      })
    };
  }

  let text = "";
  let lang = "mr";
  let requestedVoice = "Algenib";

  try {
    const body = JSON.parse(event.body || "{}");
    text = String(body.text || "").trim();
    if (body.lang === "hi" || body.lang === "mr") {
      lang = body.lang;
    }
    if (body.voice && ALLOWED_VOICES.has(String(body.voice))) {
      requestedVoice = String(body.voice);
    }
  } catch (e) {
    return {
      statusCode: 400,
      headers: HEADERS,
      body: JSON.stringify({ error: "Invalid JSON body" })
    };
  }

  if (!text) {
    return {
      statusCode: 400,
      headers: HEADERS,
      body: JSON.stringify({ error: "Missing text" })
    };
  }

  // Cap text length to protect quota
  if (text.length > 1400) {
    text = text.slice(0, 1400);
  }

  const languageLabel = lang === "hi" ? "Hindi" : "Marathi";
  const steeredPrompt =
    `Speak only the following ${languageLabel} text in a deep, resonant, dignified, warm, witty, and authoritative game-show host baritone voice with natural dramatic pauses. Do not read these instructions aloud:\n\n` +
    text;

  const ttsUrl =
    "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=" +
    encodeURIComponent(apiKey);

  const payload = {
    contents: [
      {
        parts: [{ text: steeredPrompt }]
      }
    ],
    generationConfig: {
      responseModalities: ["AUDIO"],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: requestedVoice }
        }
      }
    }
  };

  try {
    const upstream = await fetch(ttsUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    if (!upstream.ok) {
      const errTxt = await upstream.text().catch(() => "");
      return {
        statusCode: upstream.status,
        headers: HEADERS,
        body: JSON.stringify({
          error: "Gemini TTS error",
          status: upstream.status,
          detail: errTxt.slice(0, 300)
        })
      };
    }

    const json = await upstream.json();
    const parts = json?.candidates?.[0]?.content?.parts || [];
    const audioPart = parts.find(
      (p) => p?.inlineData?.data && p?.inlineData?.mimeType
    );

    const audioData = audioPart?.inlineData?.data;
    const mimeType = audioPart?.inlineData?.mimeType;

    if (!audioData || !mimeType) {
      return {
        statusCode: 502,
        headers: HEADERS,
        body: JSON.stringify({ error: "No audio returned by Gemini TTS" })
      };
    }

    return {
      statusCode: 200,
      headers: {
        ...HEADERS,
        "Cache-Control": "public, max-age=86400"
      },
      body: JSON.stringify({
        data: audioData,
        mimeType,
        voice: requestedVoice,
        lang
      })
    };
  } catch (err) {
    return {
      statusCode: 502,
      headers: HEADERS,
      body: JSON.stringify({
        error: "Failed to reach Gemini TTS",
        message: String(err?.message || err)
      })
    };
  }
};
