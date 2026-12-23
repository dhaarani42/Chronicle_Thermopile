# Emberbound: The Shifting Manuscript

A self-contained, two-page thermal logic puzzle made with HTML, CSS, JavaScript, and Canvas. There is no build step, server, or third-party runtime dependency.

## Play locally

Open `index.html` in a modern desktop or mobile browser. The game uses no external assets or runtime dependencies and works offline.

## How to play

- Select a hot or cooling ember by clicking it, or move the board cursor with the arrow keys/WASD and press Space when it rests on a cell. When a circuit is connected, Space tends it instead.
- Move a selected ember one neighboring space with the arrows/WASD. You can also drag and drop it one space, or click an adjacent empty space.
- Press **R** to rotate the selected ember's rune port clockwise. With nothing selected, **R** restarts the page.
- Join each hot/cold pair so the cells touch and their ports face each other. Heat moves from hot to cold on each valid action and fills that lane's door.
- Press **Space** or **Tend the heat** to advance a connected circuit.
- Every fifth valid move, turn, or tending action rotates gravity clockwise and shifts the embers one space in that direction.
- Open every door before the page's ink-action counter reaches zero. **P** or **Esc** pauses; use the sound button to mute or unmute.

The First Page introduces the circuit and gravity turn. The Divided Chapter adds a second lane and door, extra rune orientations, and a shorter ink budget. Completing the first page unlocks the second; progress is saved in the browser when local storage is available.

## Browser regression checks

Open `index.html?test=1` to run the offline browser checks. The test-only controls are enabled only for that URL; ordinary game sessions do not expose them.
