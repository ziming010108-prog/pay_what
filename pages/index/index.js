const { parseBillInput } = require("../../utils/ai-client");
const { transcribeAudio } = require("../../utils/asr-client");
const { saveBill, getRecentBills } = require("../../utils/bill-store");
const { formatAmount, formatTime, formatDateLabel, billTitle } = require("../../utils/format");
const { getNavMetrics } = require("../../utils/nav");

function presentBill(bill) {
  const hasMissingAmount = !Number.isFinite(Number(bill.amount)) || Number(bill.amount) <= 0;
  return {
    ...bill,
    title: billTitle(bill),
    displayAmount: formatAmount(bill.amount, bill.type),
    timeLabel: formatTime(bill.time),
    dateLabel: formatDateLabel(bill.time),
    hasMissingAmount,
    reviewHint: hasMissingAmount ? "金额需要补充" : "待确认"
  };
}

Page({
  data: {
    inputText: "",
    menuOpen: false,
    messages: [
      {
        id: "welcome",
        type: "ai",
        kind: "text",
        text: "说一句或打一行，我来帮你整理成账单。"
      }
    ],
    unconfirmedBills: [],
    unconfirmedRecent: [],
    confirmedRecent: [],
    scrollTarget: "",
    recording: false,
    voiceStatus: "",
    recorderReady: false,
    navHeight: 103,
    statusBarHeight: 59,
    drawerTop: 121,
    capsuleReserve: 104,
    rightActionOffset: 112,
    navContentTop: 65,
    navButtonHeight: 32
  },

  onLoad() {
    this.setData(getNavMetrics());
    this.initRecorder();
    this.refreshBills();
  },

  onShow() {
    this.refreshBills();
  },

  refreshBills() {
    const recent = getRecentBills(8).map(presentBill);
    this.setData({
      unconfirmedBills: recent.filter((bill) => bill.status === "unconfirmed"),
      unconfirmedRecent: recent.filter((bill) => bill.status === "unconfirmed"),
      confirmedRecent: recent.filter((bill) => bill.status === "confirmed")
    });
  },

  handleInput(event) {
    this.setData({ inputText: event.detail.value });
  },

  initRecorder() {
    if (!wx.getRecorderManager) return;
    this.recorderManager = wx.getRecorderManager();
    this.recorderManager.onStop((result) => {
      this.handleRecorderStop(result.tempFilePath);
    });
    this.recorderManager.onError(() => {
      this.setData({ recording: false, voiceStatus: "" });
      wx.showToast({ title: "录音失败，请用文字输入", icon: "none" });
    });
    this.setData({ recorderReady: true });
  },

  handleVoiceTap() {
    if (!this.data.recorderReady || !this.recorderManager) {
      this.handleRecorderStop("");
      return;
    }

    if (this.data.recording) {
      this.setData({ recording: false, voiceStatus: "正在识别..." });
      this.recorderManager.stop();
      return;
    }

    this.setData({ recording: true, voiceStatus: "录音中，再点一次结束" });
    this.recorderManager.start({
      duration: 60000,
      sampleRate: 16000,
      numberOfChannels: 1,
      encodeBitRate: 48000,
      format: "mp3"
    });
    wx.showToast({ title: "开始录音", icon: "none" });
  },

  async handleRecorderStop(filePath) {
    const result = await transcribeAudio(filePath);
    this.setData({
      inputText: result.text,
      recording: false,
      voiceStatus: ""
    });
    wx.showToast({
      title: result.source === "backend" ? "语音已识别" : "语音已回填",
      icon: "none"
    });
  },

  async handleSend() {
    const text = this.data.inputText.trim();
    if (!text) {
      wx.showToast({ title: "请输入记账内容", icon: "none" });
      return;
    }

    const userMessage = {
      id: `user-${Date.now()}`,
      type: "user",
      kind: "text",
      text
    };
    const parsedResult = await parseBillInput(text);
    const parsedBills = parsedResult.bills.map((bill) => saveBill(bill));
    const billMessage = {
      id: `bill-${parsedBills[0].id}`,
      type: "ai",
      kind: "bill",
      bill: presentBill(parsedBills[0])
    };
    const needsAmount = parsedBills.some((bill) => !Number.isFinite(Number(bill.amount)) || Number(bill.amount) <= 0);
    const helperMessage = {
      id: `helper-${Date.now()}`,
      type: "ai",
      kind: "text",
      text: needsAmount
        ? "我先整理成待确认账单了，但金额需要你在确认页补充。"
        : parsedBills.length > 1
          ? `我整理出 ${parsedBills.length} 笔待确认账单，之后你可以从左侧菜单处理。`
          : "我整理出一笔待确认账单，之后你可以从左侧菜单处理。"
    };

    this.setData({
      inputText: "",
      messages: [
        ...this.data.messages,
        userMessage,
        helperMessage,
        ...parsedBills.map((bill) => ({
          id: `bill-${bill.id}`,
          type: "ai",
          kind: "bill",
          bill: presentBill(bill)
        }))
      ],
      scrollTarget: `msg-${billMessage.id}`
    });
    this.refreshBills();
  },

  openMenu() {
    this.refreshBills();
    this.setData({ menuOpen: true });
  },

  closeDrawers() {
    this.setData({ menuOpen: false });
  },

  goConfirm() {
    this.closeDrawers();
    wx.navigateTo({ url: "/pages/confirm/confirm" });
  },

  goLedger() {
    this.closeDrawers();
    wx.navigateTo({ url: "/pages/ledger/ledger" });
  },

  goStats() {
    this.closeDrawers();
    wx.navigateTo({ url: "/pages/stats/stats" });
  },

  goBackup() {
    this.closeDrawers();
    wx.navigateTo({ url: "/pages/backup/backup" });
  },

  tapRecentBill(event) {
    const { id, status } = event.currentTarget.dataset;
    this.closeDrawers();
    if (status === "unconfirmed") {
      wx.navigateTo({ url: `/pages/confirm/confirm?target=${id}` });
      return;
    }
    wx.navigateTo({ url: `/pages/ledger/ledger?target=${id}` });
  }
});
