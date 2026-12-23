registerEmberboundTest("Rune rotation advances clockwise", async ({ api, equal, fresh }) => {
  await fresh(0);
  api.select("cinder");
  api.rotate();
  const state = api.snapshot();
  equal(state.cells.find(cell => cell.id === "cinder").dir, 2);
  equal(state.actions, 1);
});
