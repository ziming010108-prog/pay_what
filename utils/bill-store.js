const STORAGE_KEY = "ai_bookkeeping_bills";

let memoryBills = [];

function hasWx() {
  return typeof wx !== "undefined" && wx.getStorageSync && wx.setStorageSync;
}

function readRawBills() {
  if (hasWx()) {
    return wx.getStorageSync(STORAGE_KEY) || [];
  }
  return memoryBills;
}

function writeRawBills(bills) {
  if (hasWx()) {
    wx.setStorageSync(STORAGE_KEY, bills);
    return bills;
  }
  memoryBills = bills;
  return bills;
}

function sortBillsByActivity(bills) {
  return [...bills].sort((a, b) => {
    const left = new Date(b.updated_at || b.created_at || b.time).getTime();
    const right = new Date(a.updated_at || a.created_at || a.time).getTime();
    return left - right;
  });
}

function sortBillsByBillTime(bills) {
  return [...bills].sort((a, b) => {
    const left = new Date(b.time || b.confirmed_at || b.updated_at || b.created_at).getTime();
    const right = new Date(a.time || a.confirmed_at || a.updated_at || a.created_at).getTime();
    return left - right;
  });
}

function getBills() {
  return sortBillsByActivity(readRawBills());
}

function getBillsByStatus(status) {
  return getBills().filter((bill) => bill.status === status);
}

function getRecentBills(limit = 8) {
  return getBills().slice(0, limit);
}

function getConfirmedLedgerBills() {
  return sortBillsByBillTime(getBillsByStatus("confirmed"));
}

function saveBill(bill) {
  const bills = getBills();
  const index = bills.findIndex((item) => item.id === bill.id);
  const next = { ...bill, updated_at: new Date().toISOString() };
  if (index >= 0) bills[index] = next;
  else bills.unshift(next);
  writeRawBills(sortBillsByActivity(bills));
  return next;
}

function updateBill(id, patch) {
  const bills = getBills();
  const index = bills.findIndex((bill) => bill.id === id);
  if (index < 0) return null;
  const updated = { ...bills[index], ...patch, updated_at: new Date().toISOString() };
  bills[index] = updated;
  writeRawBills(sortBillsByActivity(bills));
  return updated;
}

function confirmBill(id) {
  return updateBill(id, {
    status: "confirmed",
    confirmed_at: new Date().toISOString()
  });
}

function deleteBill(id) {
  const bills = getBills();
  const nextBills = bills.filter((bill) => bill.id !== id);
  if (nextBills.length === bills.length) return false;
  writeRawBills(nextBills);
  return true;
}

function replaceBills(nextBills = []) {
  writeRawBills(sortBillsByActivity(nextBills));
  return getBills();
}

function resetBills(nextBills = []) {
  writeRawBills(nextBills);
}

module.exports = {
  STORAGE_KEY,
  getBills,
  getBillsByStatus,
  getRecentBills,
  getConfirmedLedgerBills,
  saveBill,
  updateBill,
  confirmBill,
  deleteBill,
  replaceBills,
  resetBills,
  sortBillsByActivity,
  sortBillsByBillTime
};
