const test = require("node:test");
const assert = require("node:assert/strict");
const {
  getCategoryRanking,
  getLast7DaysTrend,
  getMonthStats
} = require("../utils/bill-analytics");

const NOW = new Date("2026-04-24T12:00:00+08:00");

test("computes current month income, expense, and balance", () => {
  const stats = getMonthStats(
    [
      { amount: 36, type: "支出", time: "2026-04-24T04:00:00.000Z" },
      { amount: 8000, type: "收入", time: "2026-04-23T04:00:00.000Z" },
      { amount: 99, type: "支出", time: "2026-03-24T04:00:00.000Z" }
    ],
    NOW
  );

  assert.equal(stats.billCount, 2);
  assert.equal(stats.expense, 36);
  assert.equal(stats.income, 8000);
  assert.equal(stats.balance, 7964);
});

test("ranks expense categories for current month", () => {
  const ranking = getCategoryRanking(
    [
      { amount: 36, type: "支出", category: "餐饮", time: "2026-04-24T04:00:00.000Z" },
      { amount: 42, type: "支出", category: "交通", time: "2026-04-23T04:00:00.000Z" },
      { amount: 12, type: "支出", category: "餐饮", time: "2026-04-22T04:00:00.000Z" }
    ],
    NOW
  );

  assert.deepEqual(ranking.map((item) => item.category), ["餐饮", "交通"]);
  assert.equal(ranking[0].amount, 48);
});

test("builds a seven day trend", () => {
  const trend = getLast7DaysTrend(
    [{ amount: 36, type: "支出", time: "2026-04-24T04:00:00.000Z" }],
    NOW
  );

  assert.equal(trend.length, 7);
  assert.equal(trend[6].expense, 36);
  assert.equal(trend[6].expenseBar, 100);
});
