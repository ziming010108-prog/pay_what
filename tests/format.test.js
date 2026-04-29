const test = require("node:test");
const assert = require("node:assert/strict");
const {
  billSubtitle,
  billTitle,
  formatAmount,
  formatDateLabel,
  formatTime
} = require("../utils/format");

test("formats signed amounts by bill type", () => {
  assert.equal(formatAmount(36, "支出"), "-36.00");
  assert.equal(formatAmount(8000, "收入"), "+8000.00");
  assert.equal(formatAmount(null, "支出"), "金额待补充");
});

test("formats relative date labels", () => {
  const now = new Date("2026-04-24T12:00:00+08:00");
  assert.equal(formatDateLabel("2026-04-24T01:00:00.000Z", now), "今天");
  assert.equal(formatDateLabel("2026-04-23T01:00:00.000Z", now), "昨天");
});

test("formats title and subtitle fallback", () => {
  const bill = {
    category: "餐饮",
    merchant: "",
    note: "午餐",
    payment_method: "微信",
    time: "2026-04-24T04:30:00.000Z"
  };

  assert.equal(billTitle(bill), "午餐");
  assert.match(billSubtitle(bill), /^餐饮 · 微信 · /);
});

test("formats invalid time safely", () => {
  assert.equal(formatTime("not-a-date"), "时间待确认");
});
