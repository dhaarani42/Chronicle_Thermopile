registerEmberboundTest("First page initializes its HUD", async ({ fresh, equal }) => {
  const state = await fresh(0);
  equal(state.level, 1);
  equal(state.ink, 22);
  equal(state.energies[0], 0);
  equal(state.gravity, 2);
  equal(state.cycleActions, 0);
});
