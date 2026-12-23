registerEmberboundTest("Interactive help returns to paused play", async ({ api, assert, equal, wait }) => {
  api.reset();
  api.start(0);
  await wait(280);
  document.getElementById("help-button").click();
  await wait(280);
  assert(!document.getElementById("howto-screen").classList.contains("hidden"), "Help should open.");
  document.querySelector('[data-lesson="gravity"]').click();
  equal(document.getElementById("lesson-heading").textContent, "Every fifth action, gravity turns.");
  api.press("Escape");
  assert(!document.getElementById("game-screen").classList.contains("hidden"), "Escape should return to the game.");
  equal(document.getElementById("modal-title").textContent, "The page is paused.");
});
