const IPHONE_15_FALLBACK = {
  statusBarHeight: 59,
  navHeight: 103,
  drawerTop: 121,
  capsuleReserve: 104,
  rightActionOffset: 112,
  navContentTop: 65,
  navButtonHeight: 32
};

function getNavMetrics() {
  if (typeof wx === "undefined") return IPHONE_15_FALLBACK;

  const windowInfo = wx.getWindowInfo ? wx.getWindowInfo() : {};
  const statusBarHeight = windowInfo.statusBarHeight || IPHONE_15_FALLBACK.statusBarHeight;
  const menuButton = wx.getMenuButtonBoundingClientRect ? wx.getMenuButtonBoundingClientRect() : null;

  if (!menuButton || !menuButton.height) {
    const navButtonHeight = 32;
    return {
      statusBarHeight,
      navHeight: statusBarHeight + 44,
      drawerTop: statusBarHeight + 62,
      capsuleReserve: IPHONE_15_FALLBACK.capsuleReserve,
      rightActionOffset: IPHONE_15_FALLBACK.rightActionOffset,
      navContentTop: statusBarHeight + 6,
      navButtonHeight
    };
  }

  const gap = Math.max(menuButton.top - statusBarHeight, 4);
  const navContentHeight = menuButton.height + gap * 2;
  const navHeight = statusBarHeight + navContentHeight;

  return {
    statusBarHeight,
    navHeight,
    drawerTop: navHeight + 18,
    capsuleReserve: Math.max((windowInfo.windowWidth || 393) - menuButton.left + 8, 88),
    rightActionOffset: Math.max((windowInfo.windowWidth || 393) - menuButton.left + 12, 92),
    navContentTop: menuButton.top,
    navButtonHeight: menuButton.height
  };
}

module.exports = {
  getNavMetrics
};
