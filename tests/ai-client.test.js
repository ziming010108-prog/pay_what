const test = require("node:test");
const assert = require("node:assert/strict");
const { extractBackendBills, normalizeBackendBill, parseBillInput } = require("../utils/ai-client");

test("uses local parser when backend is not configured", async () => {
  const result = await parseBillInput("今天中午麦当劳花了 36，用微信", new Date("2026-04-24T09:00:00+08:00"));

  assert.equal(result.source, "local");
  assert.equal(result.bills.length, 1);
  assert.equal(result.bills[0].amount, 36);
});

test("normalizes backend bills with local defaults", () => {
  const bill = normalizeBackendBill(
    {
      amount: 88,
      category: "餐饮",
      type: "支出"
    },
    "晚饭 88",
    new Date("2026-04-24T09:00:00+08:00")
  );

  assert.equal(bill.amount, 88);
  assert.equal(bill.status, "unconfirmed");
  assert.equal(bill.payment_method, "未选择");
  assert.equal(bill.original_text, "晚饭 88");
});

test("extracts backend bill arrays from supported response shapes", () => {
  assert.equal(extractBackendBills({ bill: { id: "one" } }).length, 1);
  assert.equal(extractBackendBills({ bills: [{ id: "one" }, { id: "two" }] }).length, 2);
  assert.equal(extractBackendBills([{ id: "one" }]).length, 1);
});
