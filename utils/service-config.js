const SERVICE_CONFIG = {
  baseUrl: "http://192.168.1.103:8787",
  parsePath: "/parse",
  transcribePath: "/transcribe",
  timeout: 15000
};

function trimTrailingSlash(value) {
  return String(value || "").replace(/\/+$/, "");
}

function getServiceConfig() {
  if (typeof wx === "undefined" || !wx.getStorageSync) return SERVICE_CONFIG;
  const saved = wx.getStorageSync("ai_bookkeeping_service_config") || {};
  return {
    ...SERVICE_CONFIG,
    ...saved
  };
}

function hasBackend(config = getServiceConfig()) {
  return Boolean(trimTrailingSlash(config.baseUrl));
}

function buildServiceUrl(path, config = getServiceConfig()) {
  const baseUrl = trimTrailingSlash(config.baseUrl);
  return `${baseUrl}${path}`;
}

module.exports = {
  SERVICE_CONFIG,
  getServiceConfig,
  hasBackend,
  buildServiceUrl
};
