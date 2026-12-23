registerEmberboundTest("Both chapter doors can be awakened", async ({ api, assert, fresh, wait }) => {
  await fresh(1);
  api.select("cinder-west");
  api.move(1, 0);
  api.move(1, 0);
  api.select("cinder-east");
  api.move(1, 0);
  api.move(1, 0);
  api.select("rime-east");
  api.rotate();
  api.rotate();
  api.select("cinder-east");
  api.rotate();
  api.tend();
  await wait(500);
  const state = api.snapshot();
  assert(state.ended, "Both doors should complete the chapter.");
  assert(state.energies.every(energy => energy >= 32), "Both lanes should hold enough energy.");
});
