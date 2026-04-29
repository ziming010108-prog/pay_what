const test = require("node:test");
const assert = require("node:assert/strict");
const {
  hasTimeHint,
  parseBillText,
  pickAmount,
  pickCategory,
  pickMerchant,
  pickPayment,
  pickType
} = require("../utils/parser");

test("parses Chinese lunch expense with merchant and payment method", () => {
  const bill = parseBillText("今天中午麦当劳花了 36，用微信", new Date("2026-04-24T09:00:00+08:00"));

  assert.equal(bill.amount, 36);
  assert.equal(bill.type, "支出");
  assert.equal(bill.category, "餐饮");
  assert.equal(bill.merchant, "麦当劳");
  assert.equal(bill.payment_method, "微信");
  assert.equal(bill.status, "unconfirmed");
});

test("parses English merchant expense", () => {
  const bill = parseBillText("Starbucks spent 35", new Date("2026-04-24T09:00:00+08:00"));

  assert.equal(bill.amount, 35);
  assert.equal(bill.type, "支出");
  assert.equal(bill.category, "餐饮");
  assert.equal(bill.merchant, "Starbucks");
});

test("detects income category", () => {
  assert.equal(pickType("工资到账 8000"), "收入");
  assert.equal(pickCategory("工资到账 8000", "收入"), "工资");
});

test("extracts payment methods", () => {
  assert.equal(pickPayment("打车 42 支付宝"), "支付宝");
  assert.equal(pickPayment("咖啡 35"), "未选择");
});

test("amount returns null when missing", () => {
  assert.equal(pickAmount("今天喝咖啡"), null);
});

test("marks missing amount for confirmation instead of saving fake zero", () => {
  const bill = parseBillText("今天喝咖啡", new Date("2026-04-24T09:00:00+08:00"));

  assert.equal(bill.amount, null);
  assert.deepEqual(bill.missing_fields, ["amount"]);
});

test("extracts explicit dates, times, and unknown merchants", () => {
  const bill = parseBillText("4月20日 18:45 在瑞幸咖啡花了 18，用微信", new Date("2026-04-24T09:00:00+08:00"));
  const parsedDate = new Date(bill.time);

  assert.equal(parsedDate.getMonth(), 3);
  assert.equal(parsedDate.getDate(), 20);
  assert.equal(parsedDate.getHours(), 18);
  assert.equal(parsedDate.getMinutes(), 45);
  assert.equal(bill.amount, 18);
  assert.equal(bill.merchant, "瑞幸咖啡");
  assert.equal(hasTimeHint("4月20日 18:45 在瑞幸咖啡花了 18"), true);
});

test("extracts generic English merchant before spent", () => {
  assert.equal(pickMerchant("Blue Bottle spent 48"), "Blue Bottle");
});
