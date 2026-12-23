registerEmberboundTest("Cells cannot pass through occupied spaces", async ({ api, equal, fresh }) => {
  await fresh(1);
  api.select("cinder-west");
  api.move(1, 0);
  api.move(1, 0);
  equal(api.move(1, 0), false);
  equal(api.snapshot().cells.find(cell => cell.id === "cinder-west").x, 2);
});
