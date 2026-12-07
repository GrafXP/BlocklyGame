# Test fixtures

`blockly-workspace.json` is a workspace exactly as Blockly 13.4.0 saved it, for the adapter's tests (`test/compiler.test.js`). It was built in the editor lab through Blockly's own API (`workspace.newBlock`, `connection.connect`, `setDisabledReason`), not loaded from JSON, then saved with `Blockly.serialization.workspaces.save`. So it has what only Blockly writes: random block ids full of punctuation, positions, a shadow covered by a block, `disabledReasons`, and an If's `extraState`.

What it holds: when started → forever { go to grove; repeat 2 { pick up wood; *(disabled)* wait 5 steps; pick up *my item* }; go to sawmill; if planks at sawmill < 4 { unload } else if items in basket > 0 { wait 3 steps } else { wait until items in basket = 2 }; go to *my destination* }, and a stray “pick up planks” beside it. Each action's place or item is a shadow block (`connection.setShadowState`), and the settings cover theirs (Phase 6).

`e2e/programs.spec.js` checks that Blockly still loads it and saves it unchanged. If a Blockly upgrade changes what it writes, build the same workspace again the same way and save it here.

`saves/` holds saved games as children have them on their devices, for `test/kept-saves.test.js`. The game itself as of commit a745764 (`SIM_VERSION` 11, `COMPILER_VERSION` 2, schema 3) played the whole campaign from mission 1 through its session, with each mission's reference solution, and saved along the way: mission 30 just done, missions 31 and 40 at step 12, mission 70 just done, and beside mission 40, free play and mission 10 played again.

**Never record these again.** They stand for saves on children's devices, which can't be recorded again. If a change breaks them, change the game or write a migration (PLAN.md §10, “Saves are kept”).
