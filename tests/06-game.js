registerEmberboundTest("Blocked movement spends no ink", async ({ api, equal, fresh }) => {
  await fresh(0);
  api.select("cinder");
  equal(api.move(-1, 0), false);
  const state = api.snapshot();
  equal(state.ink, 22);
  equal(state.actions, 0);
  equal(state.cells.find(cell => cell.id === "cinder").x, 0);
});
