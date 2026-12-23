registerEmberboundTest("West lane cannot cross into the east lane", async ({ api, equal, fresh }) => {
  await fresh(1);
  api.select("rime-west");
  equal(api.move(1, 0), false);
  equal(api.snapshot().cells.find(cell => cell.id === "rime-west").x, 3);
});
