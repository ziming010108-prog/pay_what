const { getConfirmedLedgerBills } = require("../../utils/bill-store");
const { getCategoryRanking, getLast7DaysTrend, getMonthStats } = require("../../utils/bill-analytics");
const { getNavMetrics } = require("../../utils/nav");

function money(value) {
  return Number(value || 0).toFixed(2);
}

function presentRanking(ranking, totalExpense) {
  const maxAmount = Math.max(1, ...ranking.map((item) => item.amount));
  return ranking.map((item) => ({
    ...item,
    amountLabel: money(item.amount),
    percentLabel: `${Math.round((item.amount / Math.max(totalExpense, 1)) * 100)}%`,
    barWidth: Math.max(4, Math.round((item.amount / maxAmount) * 100))
  }));
}

function presentTrend(trend) {
  return trend.map((item) => ({
    ...item,
    expenseLabel: money(item.expense),
    barWidth: Math.max(item.expense > 0 ? 4 : 0, item.expenseBar)
  }));
}

Page({
  data: {
    stats: {
      billCount: 0,
      income: "0.00",
      expense: "0.00",
      balance: "0.00"
    },
    ranking: [],
    trend: [],
    navHeight: 103,
    statusBarHeight: 59
  },

  onLoad() {
    this.setData(getNavMetrics());
    this.refreshStats();
  },

  onShow() {
    this.refreshStats();
  },

  refreshStats() {
    const bills = getConfirmedLedgerBills();
    const stats = getMonthStats(bills);
    const ranking = getCategoryRanking(bills);
    const trend = getLast7DaysTrend(bills);
    this.setData({
      stats: {
        billCount: stats.billCount,
        income: money(stats.income),
        expense: money(stats.expense),
        balance: money(stats.balance)
      },
      ranking: presentRanking(ranking, stats.expense),
      trend: presentTrend(trend)
    });
  },

  goBackup() {
    wx.navigateTo({ url: "/pages/backup/backup" });
  },

  goBack() {
    wx.navigateBack({
      fail: () => wx.reLaunch({ url: "/pages/index/index" })
    });
  }
});
