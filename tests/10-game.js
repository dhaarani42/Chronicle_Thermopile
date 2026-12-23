registerEmberboundTest("Thermal transfer conserves heat", async ({ api, equal, fresh }) => {
  await fresh(1);
  api.select("cinder-west");
  api.move(1, 0);
  api.move(1, 0);
  const state = api.snapshot();
  const hot = state.cells.find(cell => cell.id === "cinder-west");
  const cold = state.cells.find(cell => cell.id === "rime-west");
  equal(hot.temp + cold.temp, 100);
  equal(state.energies[0], 24);
});
