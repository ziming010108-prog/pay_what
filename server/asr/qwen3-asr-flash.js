const DEFAULT_BASE_URL = "https://dashscope.aliyuncs.com/compatible-mode/v1";
const DEFAULT_MODEL = "qwen3-asr-flash";
const MAX_AUDIO_BYTES = 10 * 1024 * 1024;

const MIME_BY_FORMAT = {
  mp3: "audio/mpeg",
  mpeg: "audio/mpeg",
  wav: "audio/wav",
  wave: "audio/wav",
  m4a: "audio/mp4",
  mp4: "audio/mp4",
  aac: "audio/aac",
  flac: "audio/flac",
  ogg: "audio/ogg",
  opus: "audio/ogg",
  webm: "audio/webm"
};

function normalizeBaseUrl(value) {
  return String(value || DEFAULT_BASE_URL).replace(/\/+$/, "");
}

function getMimeType(format = "mp3") {
  const key = String(format || "mp3").toLowerCase().replace(/^\./, "");
  return MIME_BY_FORMAT[key] || "audio/mpeg";
}

function makeDataUrl(audioBuffer, format) {
  return `data:${getMimeType(format)};base64,${audioBuffer.toString("base64")}`;
}

function buildQwenAsrRequest(audioBuffer, options = {}) {
  if (!audioBuffer || audioBuffer.length === 0) {
    throw new Error("音频内容为空");
  }
  if (audioBuffer.length > MAX_AUDIO_BYTES) {
    throw new Error("Qwen3-ASR-Flash 仅适合 10MB 以内短音频");
  }

  const context = options.context || process.env.QWEN_ASR_CONTEXT || "个人记账场景，常见词包括微信、支付宝、银行卡、现金、麦当劳、星巴克、打车、地铁、工资、退款。";
  const messages = [];
  if (context) {
    messages.push({
      role: "system",
      content: [{ text: context }]
    });
  }
  messages.push({
    role: "user",
    content: [
      {
        type: "input_audio",
        input_audio: {
          data: makeDataUrl(audioBuffer, options.format || process.env.QWEN_ASR_FORMAT || "mp3")
        }
      }
    ]
  });

  const asrOptions = {
    enable_itn: options.enableItn ?? process.env.QWEN_ASR_ENABLE_ITN !== "false"
  };
  const language = options.language || process.env.QWEN_ASR_LANGUAGE;
  if (language) asrOptions.language = language;

  return {
    model: options.model || process.env.QWEN_ASR_MODEL || DEFAULT_MODEL,
    messages,
    stream: false,
    asr_options: asrOptions
  };
}

function extractQwenAsrText(data) {
  const text = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
  if (typeof text === "string" && text.trim()) return text.trim();
  throw new Error("Qwen3-ASR-Flash 未返回识别文本");
}

function extractQwenAsrMetadata(data) {
  const message = data && data.choices && data.choices[0] && data.choices[0].message;
  const annotations = (message && message.annotations) || [];
  const audioInfo = annotations.find((item) => item.type === "audio_info") || {};
  return {
    language: audioInfo.language || "",
    emotion: audioInfo.emotion || "",
    seconds: data && data.usage ? data.usage.seconds : undefined
  };
}

async function transcribeQwen3AsrFlash(audioBuffer, options = {}) {
  const apiKey = options.apiKey || process.env.DASHSCOPE_API_KEY;
  if (!apiKey) {
    throw new Error("缺少 DASHSCOPE_API_KEY");
  }

  const baseUrl = normalizeBaseUrl(options.baseUrl || process.env.DASHSCOPE_BASE_URL);
  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(buildQwenAsrRequest(audioBuffer, options))
  });

  const responseText = await response.text();
  let data;
  try {
    data = JSON.parse(responseText);
  } catch (error) {
    throw new Error(`Qwen3-ASR-Flash 返回非 JSON 内容：${responseText.slice(0, 120)}`);
  }

  if (!response.ok) {
    const message = data.error && data.error.message ? data.error.message : responseText;
    throw new Error(`Qwen3-ASR-Flash HTTP ${response.status}：${message}`);
  }

  return {
    text: extractQwenAsrText(data),
    provider: "qwen3-asr-flash",
    model: data.model || options.model || process.env.QWEN_ASR_MODEL || DEFAULT_MODEL,
    request_id: data.id || data.request_id || "",
    ...extractQwenAsrMetadata(data)
  };
}

module.exports = {
  DEFAULT_BASE_URL,
  DEFAULT_MODEL,
  MAX_AUDIO_BYTES,
  buildQwenAsrRequest,
  extractQwenAsrText,
  extractQwenAsrMetadata,
  getMimeType,
  makeDataUrl,
  transcribeQwen3AsrFlash
};
