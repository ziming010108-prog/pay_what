const test = require("node:test");
const assert = require("node:assert/strict");
const {
  DEFAULT_MODEL,
  buildQwenAsrRequest,
  extractQwenAsrMetadata,
  extractQwenAsrText,
  getMimeType,
  makeDataUrl
} = require("../server/asr/qwen3-asr-flash");

test("builds qwen3-asr-flash request with base64 audio", () => {
  const request = buildQwenAsrRequest(Buffer.from("audio"), {
    format: "mp3",
    context: "记账场景"
  });

  assert.equal(request.model, DEFAULT_MODEL);
  assert.equal(request.stream, false);
  assert.equal(request.messages[0].role, "system");
  assert.deepEqual(request.messages[0].content, [{ text: "记账场景" }]);
  assert.equal(request.messages[1].content[0].type, "input_audio");
  assert.match(request.messages[1].content[0].input_audio.data, /^data:audio\/mpeg;base64,/);
  assert.equal(request.asr_options.enable_itn, true);
});

test("maps audio formats to mime types", () => {
  assert.equal(getMimeType("mp3"), "audio/mpeg");
  assert.equal(getMimeType("wav"), "audio/wav");
  assert.equal(getMimeType("m4a"), "audio/mp4");
});

test("extracts qwen asr text and metadata", () => {
  const data = {
    model: DEFAULT_MODEL,
    choices: [
      {
        message: {
          content: "今天打车 42 元",
          annotations: [
            {
              type: "audio_info",
              language: "zh",
              emotion: "neutral"
            }
          ]
        }
      }
    ],
    usage: {
      seconds: 3
    }
  };

  assert.equal(extractQwenAsrText(data), "今天打车 42 元");
  assert.deepEqual(extractQwenAsrMetadata(data), {
    language: "zh",
    emotion: "neutral",
    seconds: 3
  });
});

test("creates a data url from audio buffer", () => {
  assert.equal(makeDataUrl(Buffer.from("a"), "wav"), "data:audio/wav;base64,YQ==");
});
