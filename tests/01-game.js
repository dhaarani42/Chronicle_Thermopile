registerEmberboundTest("Title page opens cleanly", ({ api, assert }) => {
  api.reset();
  assert(!document.getElementById("landing-screen").classList.contains("hidden"), "The landing screen should be visible.");
});
