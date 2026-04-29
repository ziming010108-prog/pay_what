const test = require("node:test");
const assert = require("node:assert/strict");
const { getNavMetrics } = require("../utils/nav");

test("falls back to iPhone 15 navigation metrics outside mini program runtime", () => {
  const metrics = getNavMetrics();

  assert.equal(metrics.statusBarHeight, 59);
  assert.equal(metrics.navHeight, 103);
  assert.equal(metrics.drawerTop, 121);
  assert.equal(metrics.capsuleReserve, 104);
  assert.equal(metrics.rightActionOffset, 112);
  assert.equal(metrics.navContentTop, 65);
  assert.equal(metrics.navButtonHeight, 32);
});
