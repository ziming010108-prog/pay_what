const DEFAULT_ENDPOINT = "https://nls-gateway-cn-shanghai.aliyuncs.com/stream/v1/asr";

function appendParam(url, key, value) {
  if (value === undefined || value === null || value === "") return url;
  const separator = url.includes("?") ? "&" : "?";
  return `${url}${separator}${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`;
}

function buildAliyunNlsUrl(options = {}) {
  let url = options.endpoint || process.env.ALIYUN_NLS_ENDPOINT || DEFAULT_ENDPOINT;
  url = appendParam(url, "appkey", options.appkey || process.env.ALIYUN_NLS_APPKEY);
  url = appendParam(url, "format", options.format || process.env.ALIYUN_NLS_FORMAT || "mp3");
  url = appendParam(url, "sample_rate", options.sampleRate || process.env.ALIYUN_NLS_SAMPLE_RATE || 16000);
  url = appendParam(url, "enable_punctuation_prediction", options.enablePunctuationPrediction ?? true);
  url = appendParam(url, "enable_inverse_text_normalization", options.enableInverseTextNormalization ?? true);
  url = appendParam(url, "enable_voice_detection", options.enableVoiceDetection ?? false);
  url = appendParam(url, "vocabulary_id", options.vocabularyId || process.env.ALIYUN_NLS_VOCABULARY_ID);
  url = appendParam(url, "customization_id", options.customizationId || process.env.ALIYUN_NLS_CUSTOMIZATION_ID);
  return url;
}

function normalizeAliyunNlsResponse(data) {
  if (!data || typeof data !== "object") {
    throw new Error("阿里云 ASR 返回内容不是 JSON 对象");
  }
  if (data.status === 20000000 && String(data.result || "").trim()) {
    return {
      text: String(data.result).trim(),
      provider: "aliyun-nls",
      task_id: data.task_id || ""
    };
  }
  throw new Error(data.message || `阿里云 ASR 失败：${data.status || "UNKNOWN"}`);
}

async function transcribeAliyunNls(audioBuffer, options = {}) {
  const appkey = options.appkey || process.env.ALIYUN_NLS_APPKEY;
  const token = options.token || process.env.ALIYUN_NLS_TOKEN;
  if (!appkey || !token) {
    throw new Error("缺少 ALIYUN_NLS_APPKEY 或 ALIYUN_NLS_TOKEN");
  }
  if (!audioBuffer || audioBuffer.length === 0) {
    throw new Error("音频内容为空");
  }

  const response = await fetch(buildAliyunNlsUrl({ ...options, appkey }), {
    method: "POST",
    headers: {
      "X-NLS-Token": token,
      "Content-Type": "application/octet-stream",
      "Content-Length": String(audioBuffer.length)
    },
    body: audioBuffer
  });

  const text = await response.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch (error) {
    throw new Error(`阿里云 ASR 返回非 JSON 内容：${text.slice(0, 120)}`);
  }

  if (!response.ok) {
    throw new Error(data.message || `阿里云 ASR HTTP ${response.status}`);
  }
  return normalizeAliyunNlsResponse(data);
}

module.exports = {
  DEFAULT_ENDPOINT,
  buildAliyunNlsUrl,
  normalizeAliyunNlsResponse,
  transcribeAliyunNls
};
