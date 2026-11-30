// Netlify Serverless Function Proxy for Krishithon Pro Quiz (Marathi KBC Baritone Voice)
// Stores GEMINI_API_KEY securely in Netlify Environment Variables — never exposed to browsers!

const HEADERS = {
  "Content-Type": "application/json",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type"
};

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
      body: JSON.stringify({ error: "GEMINI_API_KEY is not configured in Netlify Environment Variables" })
    };
  }

  let text = "";
  try {
    const body = JSON.parse(event.body || "{}");
    text = String(body.text || "").trim();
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

  const ttsUrl =
    "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=" +
    encodeURIComponent(apiKey);

  const payload = {
    contents: [
      {
        parts: [
          {
            text:
              "Say in a deep, resonant, warm, witty, funny, dignified, compassionate, and motivating Amitabh Bachchan KBC game-show host baritone voice in Marathi with dramatic KBC style pauses: " +
              text
          }
        ]
      }
    ],
    generationConfig: {
      responseModalities: ["AUDIO"],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: "Algenib" }
        }
      }
    },
    model: "gemini-2.5-flash-preview-tts"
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
        body: JSON.stringify({ error: "Gemini TTS error", status: upstream.status, detail: errTxt.slice(0, 200) })
      };
    }

    const json = await upstream.json();
    const part =
      json &&
      json.candidates &&
      json.candidates[0] &&
      json.candidates[0].content &&
      json.candidates[0].content.parts &&
      json.candidates[0].content.parts[0];
    const audioData = part && part.inlineData && part.inlineData.data;
    const mimeType = part && part.inlineData && part.inlineData.mimeType;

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
      body: JSON.stringify({ data: audioData, mimeType })
    };
  } catch (err) {
    return {
      statusCode: 502,
      headers: HEADERS,
      body: JSON.stringify({ error: "Failed to reach Gemini TTS", message: String(err && err.message || err) })
    };
  }
};
