const EXPENSE_CATEGORIES = [
  "餐饮",
  "交通",
  "购物",
  "娱乐",
  "住房",
  "医疗",
  "教育",
  "旅行",
  "人情",
  "其他支出"
];

const INCOME_CATEGORIES = [
  "工资",
  "奖金",
  "退款",
  "兼职",
  "投资收益",
  "其他收入"
];

const PAYMENT_METHODS = ["微信", "支付宝", "银行卡", "现金", "未选择"];

function getCategoriesByType(type) {
  return type === "收入" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
}

function fallbackCategory(type) {
  return type === "收入" ? "其他收入" : "其他支出";
}

function isValidCategory(type, category) {
  return getCategoriesByType(type).includes(category);
}

module.exports = {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
  getCategoriesByType,
  fallbackCategory,
  isValidCategory
};
