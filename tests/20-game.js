registerEmberboundTest("Fading ink ends an unfinished reading", async ({ api, assert, equal, fresh, wait }) => {
  await fresh(1);
  api.select("cinder-west");
  for (let index = 0; index < 16; index += 1) api.rotate();
  await wait(300);
  const state = api.snapshot();
  assert(state.ended, "The page should end when its ink is exhausted.");
  equal(state.ink, 0);
  equal(document.getElementById("modal-title").textContent, "The ink has faded away.");
});
