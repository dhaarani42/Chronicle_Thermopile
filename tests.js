(() => {
  "use strict";

  if (new URLSearchParams(window.location.search).get("test") !== "1") return;

  const tests = [];
  const panel = document.createElement("aside");
  panel.className = "test-panel";
  panel.setAttribute("aria-live", "polite");
  panel.innerHTML = "<h2>Browser checks</h2><p>Loading checks…</p>";
  document.body.append(panel);

  window.registerEmberboundTest = (name, run) => tests.push({ name, run });
  window.EmberboundTestUtils = {
    api: window.__emberboundTest,
    assert(condition, message) {
      if (!condition) throw new Error(message || "Expected condition to be true.");
    },
    equal(actual, expected, message) {
      if (actual !== expected) throw new Error(message || `Expected ${expected}, received ${actual}.`);
    },
    wait(milliseconds = 40) {
      return new Promise(resolve => window.setTimeout(resolve, milliseconds));
    },
    async fresh(level = 0) {
      const { api } = window.EmberboundTestUtils;
      api.reset();
      if (level === 1) api.unlockFirstPage();
      api.start(level);
      await window.EmberboundTestUtils.wait();
      return api.snapshot();
    }
  };

  const testFiles = Array.from({ length: 22 }, (_, index) =>
    `tests/${String(index + 1).padStart(2, "0")}-game.js`);

  function loadTestFile(src) {
    return new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = src;
      script.onload = resolve;
      script.onerror = () => reject(new Error(`Could not load ${src}.`));
      document.head.append(script);
    });
  }

  async function runTests() {
    const list = document.createElement("ol");
    panel.replaceChildren(panel.querySelector("h2"), list);
    let failed = 0;
    for (const test of tests) {
      const row = document.createElement("li");
      row.textContent = `${test.name} — running`;
      list.append(row);
      try {
        await test.run(window.EmberboundTestUtils);
        row.textContent = `${test.name} — passed`;
        row.className = "pass";
      } catch (error) {
        failed += 1;
        row.textContent = `${test.name} — ${error.message}`;
        row.className = "fail";
      }
    }
    const summary = document.createElement("p");
    summary.textContent = `${tests.length - failed}/${tests.length} checks passed`;
    panel.insertBefore(summary, list);
  }

  (async () => {
    for (const file of testFiles) await loadTestFile(file);
    await runTests();
  })().catch(error => {
    panel.textContent = `Browser checks could not start: ${error.message}`;
    panel.classList.add("fail");
  });
})();
