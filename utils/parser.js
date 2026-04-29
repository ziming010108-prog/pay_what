const { fallbackCategory } = require("./categories");

function makeId(prefix = "bill") {
  return `${prefix}_${Date.now()}_${Math.random().toString(16).slice(2, 8)}`;
}

function pickAmount(text) {
  const normalized = text.replace(/,/g, "");
  const contextualPatterns = [
    /(?:花了?|消费|支付|付款|spent|paid|cost|收入|到账|收到|入账|赚了?|工资到账)\s*(?:人民币|¥|￥)?\s*(\d+(?:\.\d+)?)/i,
    /(?:¥|￥)\s*(\d+(?:\.\d+)?)/,
    /(\d+(?:\.\d+)?)\s*(?:元|块|rmb|yuan|dollars?)/i
  ];
  for (const pattern of contextualPatterns) {
    const match = normalized.match(pattern);
    if (match) return Number(match[1]);
  }

  const withoutDateTime = normalized
    .replace(/\d{4}[年/-]\d{1,2}[月/-]\d{1,2}[日号]?/g, " ")
    .replace(/\d{1,2}[月/-]\d{1,2}[日号]?/g, " ")
    .replace(/\d{1,2}(?::|：)\d{1,2}/g, " ")
    .replace(/\d{1,2}点(?:\d{1,2}分?)?/g, " ");
  const matches = withoutDateTime.match(/\d+(?:\.\d+)?/g);
  if (!matches || matches.length === 0) return null;
  return Number(matches[0]);
}

function pickType(text) {
  if (/工资|收入|奖金|补贴|退款|退货|兼职|副业|利息|分红|收益|报销/.test(text)) {
    return "收入";
  }
  return "支出";
}

function pickCategory(text, type) {
  if (type === "收入") {
    if (/工资|薪资|salary/i.test(text)) return "工资";
    if (/奖金|绩效|补贴/.test(text)) return "奖金";
    if (/退款|退货|返款|refund/i.test(text)) return "退款";
    if (/兼职|副业|part.?time/i.test(text)) return "兼职";
    if (/投资|利息|分红|收益/.test(text)) return "投资收益";
    return "其他收入";
  }

  if (/饭|餐|麦当劳|肯德基|咖啡|奶茶|外卖|Starbucks|coffee|lunch|dinner/i.test(text)) return "餐饮";
  if (/打车|地铁|公交|停车|油费|taxi|metro|subway|uber|滴滴/i.test(text)) return "交通";
  if (/购物|便利店|超市|淘宝|京东|衣服|数码|买了/.test(text)) return "购物";
  if (/电影|游戏|演出|KTV|娱乐/.test(text)) return "娱乐";
  if (/房租|水电|物业|维修/.test(text)) return "住房";
  if (/药|医院|体检|医疗/.test(text)) return "医疗";
  if (/课程|书|培训|教育/.test(text)) return "教育";
  if (/酒店|机票|旅行|旅游|景点/.test(text)) return "旅行";
  if (/红包|礼物|请客|人情/.test(text)) return "人情";
  return fallbackCategory(type);
}

function pickMerchant(text) {
  const known = [
    "麦当劳",
    "肯德基",
    "Starbucks",
    "星巴克",
    "便利店",
    "地铁",
    "打车",
    "滴滴"
  ];
  const knownMerchant = known.find((merchant) => new RegExp(merchant, "i").test(text));
  if (knownMerchant) return knownMerchant;

  const englishSpent = text.match(/^\s*([a-z][a-z\s.'&-]{1,40}?)\s+(?:spent|paid|cost)/i);
  if (englishSpent) return englishSpent[1].trim();

  const chinesePatterns = [
    /在([\u4e00-\u9fa5A-Za-z0-9.'&-]{2,16})(?:花|消费|买|吃|喝)/,
    /([\u4e00-\u9fa5A-Za-z0-9.'&-]{2,16})(?:花了|消费|付款|支付)/
  ];
  for (const pattern of chinesePatterns) {
    const match = text.match(pattern);
    if (match && !/今天|昨天|前天|上午|中午|下午|晚上|微信|支付宝|银行卡|现金/.test(match[1])) {
      return match[1];
    }
  }

  return "";
}

function pickPayment(text) {
  if (/微信|wechat/i.test(text)) return "微信";
  if (/支付宝|alipay/i.test(text)) return "支付宝";
  if (/银行卡|信用卡|储蓄卡|card/i.test(text)) return "银行卡";
  if (/现金|cash/i.test(text)) return "现金";
  return "未选择";
}

function resolveTime(text, now = new Date()) {
  const date = new Date(now.getTime());
  const explicitDate = text.match(/(?:(\d{4})[年/-])?(\d{1,2})[月/-](\d{1,2})[日号]?/);
  if (explicitDate) {
    const year = explicitDate[1] ? Number(explicitDate[1]) : date.getFullYear();
    const month = Number(explicitDate[2]);
    const day = Number(explicitDate[3]);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      date.setFullYear(year, month - 1, day);
    }
  }

  if (/前天/.test(text)) date.setDate(date.getDate() - 2);
  else if (/昨天|yesterday/i.test(text)) date.setDate(date.getDate() - 1);

  const explicitTime = text.match(/(\d{1,2})(?::|：|点)(\d{1,2})?/);
  if (explicitTime) {
    const hour = Number(explicitTime[1]);
    const minute = explicitTime[2] === undefined ? 0 : Number(explicitTime[2]);
    if (hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59) {
      date.setHours(hour, minute, 0, 0);
    }
  } else if (/凌晨/.test(text)) {
    date.setHours(2, 0, 0, 0);
  } else if (/早上|上午|morning/i.test(text)) {
    date.setHours(9, 0, 0, 0);
  } else if (/中午|午饭|lunch/i.test(text)) {
    date.setHours(12, 30, 0, 0);
  } else if (/下午|咖啡/.test(text)) {
    date.setHours(15, 0, 0, 0);
  } else if (/晚上|晚饭|dinner|night/i.test(text)) {
    date.setHours(20, 0, 0, 0);
  }

  return date.toISOString();
}

function hasTimeHint(text) {
  return /今天|昨天|前天|早上|上午|中午|下午|晚上|凌晨|morning|lunch|dinner|night|yesterday|\d{1,2}[月/-]\d{1,2}|\d{1,2}(?::|：|点)\d{0,2}/i.test(text);
}

function pickNote(text, merchant) {
  if (/午餐|午饭|lunch/i.test(text)) return "午餐";
  if (/咖啡|coffee/i.test(text)) return "咖啡";
  if (/从公司回家|回家/.test(text)) return "从公司回家";
  return merchant ? "" : text.slice(0, 18);
}

function parseBillText(text, now = new Date()) {
  const original = String(text || "").trim();
  const amount = pickAmount(original);
  const type = pickType(original);
  const category = pickCategory(original, type);
  const merchant = pickMerchant(original);
  const createdAt = new Date(now.getTime()).toISOString();
  const missingFields = [];
  if (!amount || amount <= 0) missingFields.push("amount");

  return {
    id: makeId(),
    amount,
    time: resolveTime(original, now),
    type,
    category,
    merchant,
    payment_method: pickPayment(original),
    note: pickNote(original, merchant),
    original_text: original,
    status: "unconfirmed",
    missing_fields: missingFields,
    review_notes: hasTimeHint(original) ? [] : ["time_assumed"],
    created_at: createdAt,
    updated_at: createdAt,
    confirmed_at: null
  };
}

module.exports = {
  parseBillText,
  pickAmount,
  pickType,
  pickCategory,
  pickMerchant,
  pickPayment,
  resolveTime,
  hasTimeHint
};
