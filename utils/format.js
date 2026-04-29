function pad(value) {
  return String(value).padStart(2, "0");
}

function toDate(value) {
  return value instanceof Date ? value : new Date(value);
}

function formatAmount(amount, type) {
  const numericAmount = Number(amount);
  if (!Number.isFinite(numericAmount) || numericAmount <= 0) return "金额待补充";
  const sign = type === "收入" ? "+" : "-";
  return `${sign}${numericAmount.toFixed(2)}`;
}

function formatTime(value) {
  const date = toDate(value);
  if (Number.isNaN(date.getTime())) return "时间待确认";
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function formatDateLabel(value, now = new Date()) {
  const date = toDate(value);
  if (Number.isNaN(date.getTime())) return "时间待确认";
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const target = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diff = Math.round((target.getTime() - start.getTime()) / 86400000);
  if (diff === 0) return "今天";
  if (diff === -1) return "昨天";
  if (diff === -2) return "前天";
  return `${date.getMonth() + 1}月${date.getDate()}日`;
}

function formatDateKey(value) {
  const date = toDate(value);
  if (Number.isNaN(date.getTime())) return "unknown";
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function billTitle(bill) {
  return bill.merchant || bill.note || bill.category || "未命名账单";
}

function billSubtitle(bill) {
  const payment = bill.payment_method || "未选择";
  return `${bill.category} · ${payment} · ${formatTime(bill.time)}`;
}

module.exports = {
  formatAmount,
  formatTime,
  formatDateLabel,
  formatDateKey,
  billTitle,
  billSubtitle
};
