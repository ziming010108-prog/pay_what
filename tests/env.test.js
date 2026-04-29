const test = require("node:test");
const assert = require("node:assert/strict");
const { parseEnvLine } = require("../server/env");

test("parses env lines", () => {
  assert.deepEqual(parseEnvLine("DASHSCOPE_API_KEY=sk-test"), {
    key: "DASHSCOPE_API_KEY",
    value: "sk-test"
  });
  assert.deepEqual(parseEnvLine('QWEN_ASR_CONTEXT="记账场景"'), {
    key: "QWEN_ASR_CONTEXT",
    value: "记账场景"
  });
  assert.equal(parseEnvLine("# comment"), null);
});
