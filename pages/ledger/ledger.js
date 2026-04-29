const { getConfirmedLedgerBills } = require("../../utils/bill-store");
const { formatAmount, formatDateLabel, formatDateKey, billTitle, billSubtitle } = require("../../utils/format");
const { getNavMetrics } = require("../../utils/nav");

function presentBill(bill) {
  return {
    ...bill,
    title: billTitle(bill),
    subtitle: billSubtitle(bill),
    displayAmount: formatAmount(bill.amount, bill.type)
  };
}

function groupBills(bills) {
  const groups = [];
  const groupMap = new Map();
  bills.forEach((bill) => {
    const key = formatDateKey(bill.time);
    if (!groupMap.has(key)) {
      const group = {
        dateKey: key,
        label: formatDateLabel(bill.time),
        bills: []
      };
      groupMap.set(key, group);
      groups.push(group);
    }
    groupMap.get(key).bills.push(presentBill(bill));
  });
  return groups;
}

Page({
  data: {
    targetId: "",
    targetAnchor: "",
    groups: [],
    navHeight: 103,
    statusBarHeight: 59,
    capsuleReserve: 104,
    rightActionOffset: 112,
    navContentTop: 65,
    navButtonHeight: 32
  },

  onLoad(query) {
    const targetId = query.target || "";
    this.setData({
      ...getNavMetrics(),
      targetId,
      targetAnchor: targetId ? `bill-${targetId}` : ""
    });
    this.refreshBills();
  },

  onShow() {
    this.refreshBills();
  },

  refreshBills() {
    this.setData({
      groups: groupBills(getConfirmedLedgerBills())
    });
  },

  openBillDetail(event) {
    const id = event.currentTarget.dataset.id;
    wx.navigateTo({ url: `/pages/bill-detail/bill-detail?id=${id}` });
  },

  goBack() {
    wx.navigateBack({
      fail: () => wx.reLaunch({ url: "/pages/index/index" })
    });
  },

  goHome() {
    wx.reLaunch({ url: "/pages/index/index" });
  }
});
