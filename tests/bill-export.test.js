const test = require("node:test");
const assert = require("node:assert/strict");
const { billsToCSV, billsToJSON, parseBillsJSON } = require("../utils/bill-export");

const bill = {
  id: "bill_1",
  amount: 36,
  time: "2026-04-24T04:00:00.000Z",
  type: "支出",
  category: "餐饮",
  merchant: "麦当劳",
  payment_method: "微信",
  note: "午餐",
  original_text: "今天中午麦当劳花了 36，用微信",
  status: "confirmed"
};

test("exports bills to json backup", () => {
  const json = billsToJSON([bill]);
  const parsed = JSON.parse(json);

  assert.equal(parsed.version, 1);
  assert.equal(parsed.bills[0].id, "bill_1");
});

test("exports bills to csv", () => {
  const csv = billsToCSV([bill]);

  assert.match(csv, /^id,amount,time,type/);
  assert.match(csv, /bill_1,36/);
});

test("parses json backup and normalizes bills", () => {
  const bills = parseBillsJSON(JSON.stringify({ bills: [bill] }));

  assert.equal(bills.length, 1);
  assert.equal(bills[0].payment_method, "微信");
  assert.equal(bills[0].status, "confirmed");
});
