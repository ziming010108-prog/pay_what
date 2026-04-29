require("./env").loadLocalEnv();

const http = require("node:http");
const { parseBillText } = require("../utils/parser");
const { transcribeLocalDemo } = require("./asr/local");
const { transcribeAliyunNls } = require("./asr/aliyun-nls");
const { transcribeQwen3AsrFlash } = require("./asr/qwen3-asr-flash");
const { getMultipartField, getMultipartFile, parseMultipartFormData } = require("./multipart");

const PORT = Number(process.env.PORT || 8787);
const MAX_BODY_BYTES = Number(process.env.MAX_BODY_BYTES || 20 * 1024 * 1024);

function sendJSON(response, statusCode, payload) {
  response.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type,X-NLS-Token"
  });
  response.end(JSON.stringify(payload));
}

function readBody(request) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    request.on("data", (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new Error("请求体过大"));
        request.destroy();
        return;
      }
      chunks.push(chunk);
    });
    request.on("end", () => resolve(Buffer.concat(chunks)));
    request.on("error", reject);
  });
}

function parseAudioRequest(body, contentType) {
  if (/multipart\/form-data/i.test(contentType)) {
    const parts = parseMultipartFormData(body, contentType);
    const file = getMultipartFile(parts, "audio");
    if (!file) throw new Error("缺少 audio 文件字段");
    return {
      audio: file.data,
      filename: file.filename,
      format: getMultipartField(parts, "format") || process.env.QWEN_ASR_FORMAT || process.env.ALIYUN_NLS_FORMAT || "mp3",
      sampleRate: getMultipartField(parts, "sample_rate") || process.env.ALIYUN_NLS_SAMPLE_RATE || 16000
    };
  }

  return {
    audio: body,
    filename: "",
    format: process.env.QWEN_ASR_FORMAT || process.env.ALIYUN_NLS_FORMAT || "mp3",
    sampleRate: process.env.ALIYUN_NLS_SAMPLE_RATE || 16000
  };
}

function parseJSONBody(body) {
  if (!body || body.length === 0) return {};
  return JSON.parse(body.toString("utf8"));
}

function getDefaultProvider() {
  if (process.env.ASR_PROVIDER) return process.env.ASR_PROVIDER;
  if (process.env.DASHSCOPE_API_KEY) return "qwen3-asr-flash";
  return "local";
}

async function handleParse(request, response) {
  const body = await readBody(request);
  const payload = parseJSONBody(body);
  const text = String(payload.text || "").trim();

  if (!text) {
    sendJSON(response, 400, {
      error: "缺少 text 字段"
    });
    return;
  }

  const now = payload.now ? new Date(payload.now) : new Date();
  const bill = parseBillText(text, Number.isNaN(now.getTime()) ? new Date() : now);
  sendJSON(response, 200, {
    source: "server-local-parser",
    bill,
    bills: [bill]
  });
}

async function handleTranscribe(request, response) {
  const body = await readBody(request);
  const contentType = request.headers["content-type"] || "";
  const parsed = parseAudioRequest(body, contentType);
  const provider = getDefaultProvider().toLowerCase();

  if (provider === "local" || provider === "demo") {
    sendJSON(response, 200, transcribeLocalDemo());
    return;
  }

  if (provider === "qwen" || provider === "qwen3" || provider === "qwen3-asr-flash" || provider === "dashscope") {
    const result = await transcribeQwen3AsrFlash(parsed.audio, {
      format: parsed.format
    });
    sendJSON(response, 200, result);
    return;
  }

  if (provider === "aliyun" || provider === "aliyun-nls") {
    const result = await transcribeAliyunNls(parsed.audio, {
      format: parsed.format,
      sampleRate: parsed.sampleRate
    });
    sendJSON(response, 200, result);
    return;
  }

  sendJSON(response, 400, {
    error: `不支持的 ASR_PROVIDER：${provider}`
  });
}

function createServer() {
  return http.createServer(async (request, response) => {
    try {
      if (request.method === "OPTIONS") {
        sendJSON(response, 200, { ok: true });
        return;
      }

      const url = new URL(request.url, `http://${request.headers.host}`);
      if (request.method === "GET" && url.pathname === "/health") {
        sendJSON(response, 200, {
          ok: true,
          provider: getDefaultProvider()
        });
        return;
      }

      if (request.method === "POST" && url.pathname === "/transcribe") {
        await handleTranscribe(request, response);
        return;
      }

      if (request.method === "POST" && url.pathname === "/parse") {
        await handleParse(request, response);
        return;
      }

      sendJSON(response, 404, { error: "Not found" });
    } catch (error) {
      sendJSON(response, 500, {
        error: error.message || "Server error"
      });
    }
  });
}

if (require.main === module) {
  createServer().listen(PORT, () => {
    console.log(`ASR adapter listening on http://localhost:${PORT}`);
  });
}

module.exports = {
  createServer,
  parseAudioRequest,
  parseJSONBody
};
