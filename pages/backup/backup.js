const { getBills, replaceBills } = require("../../utils/bill-store");
const { billsToCSV, billsToJSON, parseBillsJSON } = require("../../utils/bill-export");
const { getNavMetrics } = require("../../utils/nav");

function copyText(text, title) {
  wx.setClipboardData({
    data: text,
    success: () => wx.showToast({ title, icon: "success" })
  });
}

Page({
  data: {
    billCount: 0,
    importText: "",
    navHeight: 103,
    statusBarHeight: 59
  },

  onLoad() {
    this.setData(getNavMetrics());
    this.refreshCount();
  },

  onShow() {
    this.refreshCount();
  },

  refreshCount() {
    this.setData({ billCount: getBills().length });
  },

  handleImportInput(event) {
    this.setData({ importText: event.detail.value });
  },

  exportJSON() {
    copyText(billsToJSON(getBills()), "JSON 已复制");
  },

  exportCSV() {
    copyText(billsToCSV(getBills()), "CSV 已复制");
  },

  importJSON() {
    const text = this.data.importText.trim();
    if (!text) {
      wx.showToast({ title: "请粘贴 JSON 备份", icon: "none" });
      return;
    }

    let bills;
    try {
      bills = parseBillsJSON(text);
    } catch (error) {
      wx.showToast({ title: error.message || "JSON 无法解析", icon: "none" });
      return;
    }

    wx.showModal({
      title: "恢复备份",
      content: `将用 ${bills.length} 笔账单覆盖当前本地账本，确定继续吗？`,
      confirmText: "恢复",
      success: (result) => {
        if (!result.confirm) return;
        replaceBills(bills);
        this.setData({ importText: "" });
        this.refreshCount();
        wx.showToast({ title: "已恢复", icon: "success" });
      }
    });
  },

  goBack() {
    wx.navigateBack({
      fail: () => wx.reLaunch({ url: "/pages/index/index" })
    });
  }
});
