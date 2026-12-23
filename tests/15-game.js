registerEmberboundTest("First door victory unlocks the next page", async ({ api, assert, fresh, wait }) => {
  await fresh(0);
  api.select("cinder");
  for (let index = 0; index < 5; index += 1) api.move(1, 0);
  api.tend();
  await wait(500);
  const state = api.snapshot();
  assert(state.ended, "The first page should be complete.");
  assert(state.completed[0], "Completing the first page should unlock the next.");
  assert(!document.getElementById("level-two-button").classList.contains("locked"), "The page selector should reflect the unlock.");
});
