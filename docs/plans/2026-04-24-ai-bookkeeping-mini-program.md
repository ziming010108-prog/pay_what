# AI Bookkeeping Mini Program Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build the MVP WeChat Mini Program for AI chat-based bookkeeping from the PRD, interaction design, and current prototype.

**Architecture:** Use native WeChat Mini Program pages and CommonJS utility modules. Keep parsing, categories, formatting, and local persistence isolated so ASR/AI services can replace the local mock parser later without changing page UI contracts.

**Tech Stack:** WeChat Mini Program WXML/WXSS/JS, CommonJS utilities, `wx` local storage, Node built-in test runner for pure utility modules.

---

### Task 1: Project Scaffold

**Files:**
- Create: `app.js`
- Create: `app.json`
- Create: `app.wxss`
- Create: `project.config.json`
- Create: `sitemap.json`
- Create: `package.json`

**Steps:**
1. Create a native Mini Program configuration with pages `pages/index/index`, `pages/confirm/confirm`, and `pages/ledger/ledger`.
2. Set warm global background, navigation style, and app metadata.
3. Add `npm test` using `node --test`.

### Task 2: Domain Utilities

**Files:**
- Create: `utils/categories.js`
- Create: `utils/format.js`
- Create: `utils/parser.js`
- Create: `utils/bill-store.js`
- Create: `tests/parser.test.js`
- Create: `tests/format.test.js`

**Steps:**
1. Implement fixed income/expense categories.
2. Implement date, amount, and display helpers.
3. Implement local AI parser adapter with deterministic rules for MVP demo input.
4. Implement local bill store wrapping `wx.getStorageSync` / `wx.setStorageSync`, with Node fallback for tests.
5. Add tests for mixed Chinese/English parsing and display formatting.

### Task 3: Home Chat Page

**Files:**
- Create: `pages/index/index.json`
- Create: `pages/index/index.wxml`
- Create: `pages/index/index.wxss`
- Create: `pages/index/index.js`

**Steps:**
1. Build top bar: menu, centered product name, history button.
2. Build chat stream with AI/user messages and unconfirmed bill cards.
3. Build bottom composer: input, voice button, send button.
4. Add left half-width menu drawer.
5. Add right half-width recent bills drawer with unconfirmed/confirmed groups.
6. Sending a message parses text into an unconfirmed bill and stays on the chat page.
7. Voice button fills recognized text into the input as the current ASR placeholder.

### Task 4: Bill Confirmation Page

**Files:**
- Create: `pages/confirm/confirm.json`
- Create: `pages/confirm/confirm.wxml`
- Create: `pages/confirm/confirm.wxss`
- Create: `pages/confirm/confirm.js`

**Steps:**
1. Render unconfirmed bills as two-column masonry cards.
2. Support editing fields through simple modal/select prompts where available.
3. Validate amount, time, type, and category before confirming.
4. Confirming a card changes status to confirmed and navigates to ledger with target ID.

### Task 5: Ledger Page

**Files:**
- Create: `pages/ledger/ledger.json`
- Create: `pages/ledger/ledger.wxml`
- Create: `pages/ledger/ledger.wxss`
- Create: `pages/ledger/ledger.js`

**Steps:**
1. Render confirmed bills only.
2. Group by date and sort descending.
3. Highlight a target bill passed through navigation query.
4. Preserve warm + deep green + clear cyan visual language.

### Task 6: Verification

**Files:**
- Modify: `README.md`

**Steps:**
1. Add setup and testing instructions.
2. Run `npm test`.
3. Run a syntax check over all JS files.
4. Note that ASR and real AI parsing are adapter placeholders for later integration.
