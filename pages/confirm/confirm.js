const { getBillsByStatus, updateBill, confirmBill } = require("../../utils/bill-store");
const { getCategoriesByType, fallbackCategory, isValidCategory, PAYMENT_METHODS } = require("../../utils/categories");
const { formatAmount, formatTime, formatDateLabel } = require("../../utils/format");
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
  const parts = toDateParts(bill.time);
  const numericAmount = Number(bill.amount);
  const hasMissingAmount = !Number.isFinite(numericAmount) || numericAmount <= 0;
  return {
    ...bill,
    ...parts,
    amountValue: hasMissingAmount ? "" : String(numericAmount),
    hasMissingAmount,
    categoryOptions: getCategoriesByType(bill.type),
    displayAmount: formatAmount(bill.amount, bill.type),
    metaLabel: `${bill.type} · ${bill.category} · ${formatDateLabel(bill.time)} ${formatTime(bill.time)}`,
    paymentLabel: bill.payment_method || "未选择",
    noteLabel: bill.note || "",
    merchantLabel: bill.merchant || ""
  };
}

Page({
  data: {
    targetId: "",
    targetAnchor: "",
    bills: [],
    types: ["支出", "收入"],
    paymentMethods: PAYMENT_METHODS,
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
      bills: getBillsByStatus("unconfirmed").map(presentBill)
    });
  },

  findBill(id) {
    return this.data.bills.find((bill) => bill.id === id);
  },

  applyPatch(id, patch) {
    const updated = updateBill(id, patch);
    if (!updated) return;
    this.refreshBills();
  },

  handleInputField(event) {
    const { id, field } = event.currentTarget.dataset;
    const value = event.detail.value;
    const normalizedAmount = Number(String(value).replace(/[,+-]/g, ""));
    this.applyPatch(id, {
      [field]: field === "amount" && value.trim() !== "" && Number.isFinite(normalizedAmount)
        ? normalizedAmount
        : field === "amount"
          ? null
          : value
    });
  },

  handleTypeChange(event) {
    const id = event.currentTarget.dataset.id;
    const type = this.data.types[Number(event.detail.value)];
    const bill = this.findBill(id);
    const category = isValidCategory(type, bill.category) ? bill.category : fallbackCategory(type);
    this.applyPatch(id, { type, category });
  },

  handleCategoryChange(event) {
    const id = event.currentTarget.dataset.id;
    const bill = this.findBill(id);
    const category = bill.categoryOptions[Number(event.detail.value)];
    this.applyPatch(id, { category });
  },

  handlePaymentChange(event) {
    const id = event.currentTarget.dataset.id;
    const payment_method = this.data.paymentMethods[Number(event.detail.value)];
    this.applyPatch(id, { payment_method });
  },

  handleDateChange(event) {
    const id = event.currentTarget.dataset.id;
    const bill = this.findBill(id);
    this.applyPatch(id, {
      time: mergeDateTime(event.detail.value, bill.timeValue)
    });
  },

  handleTimeChange(event) {
    const id = event.currentTarget.dataset.id;
    const bill = this.findBill(id);
    this.applyPatch(id, {
      time: mergeDateTime(bill.dateValue, event.detail.value)
    });
  },

  handleConfirm(event) {
    const id = event.currentTarget.dataset.id;
    const bill = this.findBill(id);
    const amount = Number(bill && bill.amount);
    if (!bill || !Number.isFinite(amount) || amount <= 0) {
      wx.showToast({ title: "请补充有效金额", icon: "none" });
      return;
    }
    if (!bill.type || !bill.category || !isValidCategory(bill.type, bill.category)) {
      wx.showToast({ title: "请确认类型和分类", icon: "none" });
      return;
    }
    if (Number.isNaN(new Date(bill.time).getTime())) {
      wx.showToast({ title: "请确认时间", icon: "none" });
      return;
    }

    confirmBill(id);
    wx.showToast({ title: "已入账", icon: "success" });
    wx.navigateTo({ url: `/pages/ledger/ledger?target=${id}` });
  },

  goBack() {
    wx.navigateBack({
      fail: () => wx.reLaunch({ url: "/pages/index/index" })
    });
  }
});
