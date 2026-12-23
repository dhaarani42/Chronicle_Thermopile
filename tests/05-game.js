registerEmberboundTest("Selecting a cell updates the hand panel", async ({ api, assert, fresh, equal }) => {
  await fresh(0);
  api.select("cinder");
  equal(api.snapshot().selected, "cinder");
  assert(document.getElementById("selected-details").textContent.includes("100°"), "The cell temperature should be visible.");
});
