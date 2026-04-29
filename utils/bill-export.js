const EXPORT_FIELDS = [
  "id",
  "amount",
  "time",
  "type",
  "category",
  "merchant",
  "payment_method",
  "note",
  "original_text",
  "status",
  "created_at",
  "updated_at",
  "confirmed_at"
];

function escapeCSV(value) {
  const text = String(value === undefined || value === null ? "" : value);
  if (/[",\n]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

function billsToJSON(bills) {
  return JSON.stringify({ version: 1, exported_at: new Date().toISOString(), bills }, null, 2);
}

function billsToCSV(bills) {
  const lines = [EXPORT_FIELDS.join(",")];
  bills.forEach((bill) => {
    lines.push(EXPORT_FIELDS.map((field) => escapeCSV(bill[field])).join(","));
  });
  return lines.join("\n");
}

function normalizeImportedBill(rawBill) {
  if (!rawBill || typeof rawBill !== "object") return null;
  if (!rawBill.id || !rawBill.time || !rawBill.type || !rawBill.category) return null;

  return {
    id: String(rawBill.id),
    amount: Number(rawBill.amount),
    time: rawBill.time,
    type: rawBill.type === "收入" ? "收入" : "支出",
    category: rawBill.category,
    merchant: rawBill.merchant || "",
    payment_method: rawBill.payment_method || "未选择",
    note: rawBill.note || "",
    original_text: rawBill.original_text || "",
    status: rawBill.status === "confirmed" ? "confirmed" : "unconfirmed",
    missing_fields: Array.isArray(rawBill.missing_fields) ? rawBill.missing_fields : [],
    review_notes: Array.isArray(rawBill.review_notes) ? rawBill.review_notes : [],
    created_at: rawBill.created_at || new Date().toISOString(),
    updated_at: rawBill.updated_at || new Date().toISOString(),
    confirmed_at: rawBill.confirmed_at || null
  };
}

function parseBillsJSON(text) {
  const parsed = JSON.parse(text);
  const rawBills = Array.isArray(parsed) ? parsed : parsed.bills;
  if (!Array.isArray(rawBills)) {
    throw new Error("备份内容不是账单数组");
  }
  const bills = rawBills.map(normalizeImportedBill).filter(Boolean);
  if (bills.length === 0 && rawBills.length > 0) {
    throw new Error("没有可导入的有效账单");
  }
  return bills;
}

module.exports = {
  EXPORT_FIELDS,
  billsToJSON,
  billsToCSV,
  parseBillsJSON,
  normalizeImportedBill
};
