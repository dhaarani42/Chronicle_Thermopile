registerEmberboundTest("Fifth valid action rotates gravity", async ({ api, equal, fresh }) => {
  await fresh(1);
  api.select("cinder-west");
  for (let index = 0; index < 5; index += 1) api.rotate();
  const state = api.snapshot();
  equal(state.gravity, 3);
  equal(state.cycleActions, 0);
  equal(state.actions, 5);
});
