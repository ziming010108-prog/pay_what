const test = require("node:test");
const assert = require("node:assert/strict");
const {
  deleteBill,
  getConfirmedLedgerBills,
  replaceBills,
  resetBills,
  sortBillsByBillTime
} = require("../utils/bill-store");

test("sorts ledger bills by bill time instead of update time", () => {
  const bills = [
    {
      id: "old-updated-recently",
      status: "confirmed",
      time: "2026-04-20T10:00:00.000Z",
      updated_at: "2026-04-24T10:00:00.000Z"
    },
    {
      id: "newer-bill",
      status: "confirmed",
      time: "2026-04-23T10:00:00.000Z",
      updated_at: "2026-04-21T10:00:00.000Z"
    }
  ];

  assert.deepEqual(sortBillsByBillTime(bills).map((bill) => bill.id), [
    "newer-bill",
    "old-updated-recently"
  ]);
});

test("returns confirmed ledger bills only", () => {
  resetBills([
    {
      id: "draft",
      status: "unconfirmed",
      time: "2026-04-24T10:00:00.000Z"
    },
    {
      id: "confirmed",
      status: "confirmed",
      time: "2026-04-23T10:00:00.000Z"
    }
  ]);

  assert.deepEqual(getConfirmedLedgerBills().map((bill) => bill.id), ["confirmed"]);
  resetBills();
});

test("deletes and replaces bills in local fallback store", () => {
  replaceBills([
    { id: "a", status: "confirmed", time: "2026-04-24T10:00:00.000Z" },
    { id: "b", status: "confirmed", time: "2026-04-23T10:00:00.000Z" }
  ]);

  assert.equal(deleteBill("a"), true);
  assert.deepEqual(getConfirmedLedgerBills().map((bill) => bill.id), ["b"]);

  replaceBills([{ id: "c", status: "confirmed", time: "2026-04-22T10:00:00.000Z" }]);
  assert.deepEqual(getConfirmedLedgerBills().map((bill) => bill.id), ["c"]);
  resetBills();
});
