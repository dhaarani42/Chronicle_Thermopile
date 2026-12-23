registerEmberboundTest("Restart restores the page's starting state", async ({ api, equal, fresh }) => {
  await fresh(0);
  api.select("cinder");
  api.move(1, 0);
  api.restart();
  const state = api.snapshot();
  equal(state.ink, 22);
  equal(state.actions, 0);
  equal(state.gravity, 2);
  equal(state.cells.find(cell => cell.id === "cinder").x, 0);
});
