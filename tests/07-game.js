registerEmberboundTest("Valid movement spends one stroke", async ({ api, equal, fresh }) => {
  await fresh(0);
  api.select("cinder");
  equal(api.move(1, 0), true);
  const state = api.snapshot();
  equal(state.ink, 21);
  equal(state.actions, 1);
  equal(state.cells.find(cell => cell.id === "cinder").x, 1);
});
