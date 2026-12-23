registerEmberboundTest("Pause freezes gameplay input", async ({ api, equal, fresh }) => {
  await fresh(0);
  api.select("cinder");
  api.pause();
  api.press("ArrowRight");
  let state = api.snapshot();
  equal(state.ink, 22);
  equal(state.cells.find(cell => cell.id === "cinder").x, 0);
  api.resume();
  api.press("ArrowRight");
  state = api.snapshot();
  equal(state.ink, 21);
  equal(state.cells.find(cell => cell.id === "cinder").x, 1);
});
