registerEmberboundTest("Second page stays locked before progress", async ({ api, assert, wait }) => {
  api.reset();
  document.getElementById("start-button").click();
  await wait(280);
  const secondPage = document.getElementById("level-two-button");
  assert(secondPage.classList.contains("locked"), "The second page should be locked.");
  secondPage.click();
  assert(document.getElementById("game-screen").classList.contains("hidden"), "A locked page should not start.");
});
