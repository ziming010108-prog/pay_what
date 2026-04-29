const fs = require("node:fs/promises");
const path = require("node:path");
require("../server/env").loadLocalEnv();
const { transcribeQwen3AsrFlash } = require("../server/asr/qwen3-asr-flash");

const SAMPLE_AUDIO_URL = "https://dashscope.oss-cn-beijing.aliyuncs.com/audios/welcome.mp3";

async function readAudioInput(input) {
  if (!input) {
    const response = await fetch(SAMPLE_AUDIO_URL);
    if (!response.ok) {
      throw new Error(`示例音频下载失败：HTTP ${response.status}`);
    }
    return {
      buffer: Buffer.from(await response.arrayBuffer()),
      format: "mp3",
      source: SAMPLE_AUDIO_URL
    };
  }

  const absolutePath = path.resolve(process.cwd(), input);
  const ext = path.extname(absolutePath).replace(/^\./, "") || "mp3";
  return {
    buffer: await fs.readFile(absolutePath),
    format: ext,
    source: absolutePath
  };
}

async function main() {
  if (!process.env.DASHSCOPE_API_KEY) {
    throw new Error("请先设置 DASHSCOPE_API_KEY");
  }

  const input = process.argv[2] || "";
  const audio = await readAudioInput(input);
  const result = await transcribeQwen3AsrFlash(audio.buffer, {
    format: audio.format,
    context: process.env.QWEN_ASR_CONTEXT
  });

  console.log(JSON.stringify({
    source: audio.source,
    provider: result.provider,
    model: result.model,
    text: result.text,
    language: result.language,
    seconds: result.seconds
  }, null, 2));
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
