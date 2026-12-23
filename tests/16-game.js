registerEmberboundTest("Divided chapter has two doors and tighter ink", async ({ equal, fresh }) => {
  const state = await fresh(1);
  equal(state.level, 2);
  equal(state.ink, 16);
  equal(state.energies.length, 2);
  equal(document.querySelectorAll("#door-list .door-row").length, 2);
});
