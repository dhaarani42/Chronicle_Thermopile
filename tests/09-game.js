registerEmberboundTest("Mismatched ports do not conduct heat", async ({ api, equal, fresh }) => {
  await fresh(1);
  api.select("rime-west");
  api.rotate();
  api.select("cinder-west");
  api.move(1, 0);
  api.move(1, 0);
  const state = api.snapshot();
  equal(state.energies[0], 0);
  equal(state.connectedLanes.length, 0);
});
