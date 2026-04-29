const test = require("node:test");
const assert = require("node:assert/strict");
const { createServer, parseJSONBody } = require("../server/index");

function listen(server) {
  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      resolve(server.address().port);
    });
  });
}

function close(server) {
  return new Promise((resolve, reject) => {
    server.close((error) => {
      if (error) reject(error);
      else resolve();
    });
  });
}

test("parses json body", () => {
  assert.deepEqual(parseJSONBody(Buffer.from('{"text":"晚饭 88"}')), {
    text: "晚饭 88"
  });
});

test("serves parse endpoint", async () => {
  const server = createServer();
  const port = await listen(server);

  try {
    const response = await fetch(`http://127.0.0.1:${port}/parse`, {
      method: "POST",
      headers: {
        "content-type": "application/json"
      },
      body: JSON.stringify({
        text: "今天中午麦当劳花了 36，用微信",
        now: "2026-04-24T09:00:00+08:00"
      })
    });
    const data = await response.json();

    assert.equal(response.status, 200);
    assert.equal(data.source, "server-local-parser");
    assert.equal(data.bills.length, 1);
    assert.equal(data.bills[0].amount, 36);
    assert.equal(data.bills[0].merchant, "麦当劳");
  } finally {
    await close(server);
  }
});
