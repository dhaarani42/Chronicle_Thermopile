registerEmberboundTest("Heat is credited to its connected lane", async ({ api, equal, fresh }) => {
  await fresh(1);
  api.select("cinder-west");
  api.move(1, 0);
  api.move(1, 0);
  const state = api.snapshot();
  equal(state.energies[0], 24);
  equal(state.energies[1], 0);
});
