registerEmberboundTest("Gravity physically shifts ember cells", async ({ api, equal, fresh }) => {
  await fresh(0);
  api.select("cinder");
  for (let index = 0; index < 5; index += 1) api.move(1, 0);
  const state = api.snapshot();
  equal(state.gravity, 3);
  equal(state.cells.find(cell => cell.id === "cinder").x, 4);
  equal(state.cells.find(cell => cell.id === "rime").x, 5);
});
