const { parseBillText } = require("./parser");
const { buildServiceUrl, getServiceConfig, hasBackend } = require("./service-config");

function requestJSON(url, data, timeout) {
  return new Promise((resolve, reject) => {
    if (typeof wx === "undefined" || !wx.request) {
      reject(new Error("wx.request unavailable"));
      return;
    }

    wx.request({
      url,
      method: "POST",
      data,
      timeout,
      header: {
        "content-type": "application/json"
      },
      success(response) {
        const statusCode = response.statusCode || 0;
        if (statusCode >= 200 && statusCode < 300) {
          resolve(response.data);
          return;
        }
        reject(new Error(`AI service returned ${statusCode}`));
      },
      fail(error) {
        reject(new Error(error.errMsg || "AI service request failed"));
      }
    });
  });
}

function normalizeBackendBill(rawBill, originalText, now) {
  const fallback = parseBillText(originalText, now);
  const bill = {
    ...fallback,
    ...rawBill,
    id: rawBill.id || fallback.id,
    original_text: rawBill.original_text || originalText,
    status: "unconfirmed",
    created_at: rawBill.created_at || fallback.created_at,
    updated_at: rawBill.updated_at || fallback.updated_at,
    confirmed_at: null
  };

  if (!bill.payment_method) bill.payment_method = "未选择";
  if (!Array.isArray(bill.missing_fields)) {
    bill.missing_fields = !bill.amount || Number(bill.amount) <= 0 ? ["amount"] : [];
  }
  if (!Array.isArray(bill.review_notes)) bill.review_notes = [];

  return bill;
}

function extractBackendBills(data) {
  if (!data) return [];
  if (Array.isArray(data.bills)) return data.bills;
  if (data.bill) return [data.bill];
  if (Array.isArray(data)) return data;
  return [];
}

async function parseBillInput(text, now = new Date()) {
  const config = getServiceConfig();
  if (!hasBackend(config)) {
    return {
      source: "local",
      bills: [parseBillText(text, now)]
    };
  }

  try {
    const data = await requestJSON(
      buildServiceUrl(config.parsePath, config),
      { text, now: now.toISOString() },
      config.timeout
    );
    const bills = extractBackendBills(data).map((bill) => normalizeBackendBill(bill, text, now));
    if (bills.length > 0) {
      return {
        source: "backend",
        bills
      };
    }
    throw new Error("AI service returned no bills");
  } catch (error) {
    return {
      source: "local",
      warning: error.message,
      bills: [parseBillText(text, now)]
    };
  }
}

module.exports = {
  parseBillInput,
  normalizeBackendBill,
  extractBackendBills
};
