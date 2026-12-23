registerEmberboundTest("Gameplay key capture does not trap menus", ({ api, assert }) => {
  api.reset();
  const menuEvent = new KeyboardEvent("keydown", { key: " ", bubbles: true, cancelable: true });
  document.dispatchEvent(menuEvent);
  assert(!menuEvent.defaultPrevented, "Space should remain available to menu controls.");
  api.start(0);
  const gameEvent = new KeyboardEvent("keydown", { key: " ", bubbles: true, cancelable: true });
  document.dispatchEvent(gameEvent);
  assert(gameEvent.defaultPrevented, "Space should not scroll during gameplay.");
});
