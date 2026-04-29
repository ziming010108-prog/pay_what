const { getBills, updateBill, deleteBill } = require("../../utils/bill-store");
const { getCategoriesByType, fallbackCategory, isValidCategory, PAYMENT_METHODS } = require("../../utils/categories");
const { getNavMetrics } = require("../../utils/nav");

function pad(value) {
  return String(value).padStart(2, "0");
}

function toDateParts(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    const now = new Date();
    return {
      dateValue: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`,
      timeValue: `${pad(now.getHours())}:${pad(now.getMinutes())}`
    };
  }
  return {
    dateValue: `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`,
    timeValue: `${pad(date.getHours())}:${pad(date.getMinutes())}`
  };
}

function mergeDateTime(dateValue, timeValue) {
  const [year, month, day] = dateValue.split("-").map(Number);
  const [hour, minute] = timeValue.split(":").map(Number);
  return new Date(year, month - 1, day, hour, minute, 0, 0).toISOString();
}

function presentBill(bill) {
  if (!bill) return null;
  return {
    ...bill,
    ...toDateParts(bill.time),
    amountValue: String(Number(bill.amount) || ""),
    categoryOptions: getCategoriesByType(bill.type),
    paymentLabel: bill.payment_method || "未选择"
  };
}

Page({
  data: {
    id: "",
    bill: null,
    types: ["支出", "收入"],
    paymentMethods: PAYMENT_METHODS,
    navHeight: 103,
    statusBarHeight: 59
  },

  onLoad(query) {
    this.setData({
      ...getNavMetrics(),
      id: query.id || ""
    });
    this.refreshBill();
  },

  onShow() {
    this.refreshBill();
  },

  refreshBill() {
    const bill = getBills().find((item) => item.id === this.data.id);
    this.setData({ bill: presentBill(bill) });
  },

  patchBill(patch) {
    const updated = updateBill(this.data.id, patch);
    if (!updated) {
      wx.showToast({ title: "账单不存在", icon: "none" });
      return;
    }
    this.setData({ bill: presentBill(updated) });
  },

  handleInput(event) {
    const field = event.currentTarget.dataset.field;
    const value = event.detail.value;
    if (field === "amount") {
      const amount = Number(String(value).replace(/[,+-]/g, ""));
      this.patchBill({ amount: Number.isFinite(amount) ? amount : null });
      return;
    }
    this.patchBill({ [field]: value });
  },

  handleTypeChange(event) {
    const type = this.data.types[Number(event.detail.value)];
    const current = this.data.bill;
    const category = isValidCategory(type, current.category) ? current.category : fallbackCategory(type);
    this.patchBill({ type, category });
  },

  handleCategoryChange(event) {
    const category = this.data.bill.categoryOptions[Number(event.detail.value)];
    this.patchBill({ category });
  },

  handlePaymentChange(event) {
    const payment_method = this.data.paymentMethods[Number(event.detail.value)];
    this.patchBill({ payment_method });
  },

  handleDateChange(event) {
    this.patchBill({
      time: mergeDateTime(event.detail.value, this.data.bill.timeValue)
    });
  },

  handleTimeChange(event) {
    this.patchBill({
      time: mergeDateTime(this.data.bill.dateValue, event.detail.value)
    });
  },

  handleDelete() {
    wx.showModal({
      title: "删除账单",
      content: "删除后无法在本地恢复，确定删除吗？",
      confirmText: "删除",
      confirmColor: "#C05050",
      success: (result) => {
        if (!result.confirm) return;
        deleteBill(this.data.id);
        wx.showToast({ title: "已删除", icon: "success" });
        wx.navigateBack({
          fail: () => wx.reLaunch({ url: "/pages/ledger/ledger" })
        });
      }
    });
  },

  goBack() {
    wx.navigateBack({
      fail: () => wx.reLaunch({ url: "/pages/ledger/ledger" })
    });
  }
});
