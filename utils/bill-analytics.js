const { formatDateKey } = require("./format");

function toNumber(value) {
  const amount = Number(value);
  return Number.isFinite(amount) ? amount : 0;
}

function isSameMonth(value, now = new Date()) {
  const date = new Date(value);
  return (
    !Number.isNaN(date.getTime()) &&
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth()
  );
}

function getMonthStats(bills, now = new Date()) {
  const monthBills = bills.filter((bill) => isSameMonth(bill.time, now));
  const totals = monthBills.reduce(
    (result, bill) => {
      const amount = toNumber(bill.amount);
      if (bill.type === "收入") result.income += amount;
      else result.expense += amount;
      return result;
    },
    { income: 0, expense: 0 }
  );

  return {
    billCount: monthBills.length,
    income: totals.income,
    expense: totals.expense,
    balance: totals.income - totals.expense
  };
}

function getCategoryRanking(bills, now = new Date(), limit = 6) {
  const map = new Map();
  bills
    .filter((bill) => bill.type !== "收入" && isSameMonth(bill.time, now))
    .forEach((bill) => {
      const key = bill.category || "其他支出";
      map.set(key, (map.get(key) || 0) + toNumber(bill.amount));
    });

  return [...map.entries()]
    .map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount)
    .slice(0, limit);
}

function getLast7DaysTrend(bills, now = new Date()) {
  const days = [];
  for (let index = 6; index >= 0; index -= 1) {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - index);
    days.push({
      key: formatDateKey(date),
      label: `${date.getMonth() + 1}/${date.getDate()}`,
      expense: 0,
      income: 0
    });
  }
  const dayMap = new Map(days.map((day) => [day.key, day]));

  bills.forEach((bill) => {
    const key = formatDateKey(bill.time);
    const day = dayMap.get(key);
    if (!day) return;
    if (bill.type === "收入") day.income += toNumber(bill.amount);
    else day.expense += toNumber(bill.amount);
  });

  const maxExpense = Math.max(1, ...days.map((day) => day.expense));
  return days.map((day) => ({
    ...day,
    expenseBar: Math.round((day.expense / maxExpense) * 100)
  }));
}

module.exports = {
  getMonthStats,
  getCategoryRanking,
  getLast7DaysTrend,
  isSameMonth
};
