# BlocklyBots: campaign part two, the wide island

6 December 2026 · Content specification and record. Missions 71–80 (chapters 15–16) are built; 81–100 (chapters 17–20) are proposed.

This plan replaces missions 71–105 of [campaign plan v2](campaign-planv2.md), which were discarded on 6 December 2026 before any of them were built. Missions 1–70 and the free level after 30 stay exactly as they are. Optional workshops A and B (memory, blocks of one's own) stay as v2 plans them; workshop C (messages) now follows mission 75, where teams are taught, instead of 85.

## Why part two

Children played the campaign up to mission 70 and enjoyed it, but said it was getting repetitive. Missions 1–70 teach one idea at a time with one program for one robot, on one small island, and by chapter 14 that pattern was what the children noticed most. They want the whole economy running, battles, and an opponent with room of its own.

Part two changes the pattern, not just the content:

- **A bigger island.** The wide island is 64 by 40 cells, twice as wide as the first. Two rivers cut it into three lands, each crossed by two bridges. The west is the player's, the middle is nobody's (the richest mine is there), and the east belongs to the rival. Routes are long enough that where things are built, and which bridge is used, matter.
- **Projects, not exercises.** A mission asks for an outcome, such as two guards made from raw materials, a mine taken and held, or an outpost brought down. Often the child writes several programs to get there: a team's, a building's, a workshop's. Briefings say what is wanted and what is there, not how to build it. Hints still go from Look to Show me.
- **One program, many robots, early.** Shared team programs and per-robot settings (`my source`, `my item`, `my destination`) come first, in chapter 15. They are what makes a large economy writable without writing the same trip eight times, which was the repetition the children complained about.
- **A rival that plays by the same rules.** The computer's side has a camp, buildings and robots, all running programs from the mission. The child can open any of them and read it, but can't change it. Reading the rival's plan is part of the strategy.
- **Battles.** Camps and the rival's outpost have shields. A battle is won by bringing a building's shield to nothing while your camp's shield holds.

## Rules on the wide island

These were built for chapters 15–16 and hold for all of part two.

1. **Islands.** A mission names its island (`island: "wide"`). Its world is built from that island's base and catalogue (`src/content/missions/islands.js`, `wide.js`). The wide island's base is the camp and the grove, with no robot; each mission adds the robots it is about. Both islands are the campaign's content, so a save on either one loads the same way.
2. **Sides.** Robots were already on a side. Now buildings can be too: a rival building says `side: "opponent"`, and a player's building says nothing. A robot uses only its own side's buildings. Taking from, unloading into, or supplying the other side's building stops the program with “That belongs to the rival” (`error.theirs`). Deposits belong to nobody.
3. **Homes.** A robot goes home, repairs and reboots at its own side's camp. A visitor with no camp on its side still goes to its landing.
4. **The rival's programs.** A program run by a rival robot or building, or one of a rival team's, is the rival's (`isTheirs`, `src/sim/bindings.js`). The world refuses to publish a new version of it, give it to a player's robot, or let a player's robot join a rival team. The editor opens it to read only, with markers but no toolbox and no Apply. The library marks it as the rival's and offers only Read and Copy. Rival robots made at a rival building are on the rival's side and named Rival n. Each side counts its own robots against the island's limit.
5. **Building shields.** A mission can give a building a shield (`shields: { camp: 10 }`). When an Advance finds no enemy robot in range, it fires at an enemy building in range that still has shield left. Range is measured to the nearest cell of the building's footprint. Guard never fires at buildings: it protects a place, it doesn't attack one. A building whose shield is gone has fallen. It can't be hit again, and it isn't repaired.
6. **Goals.** Three new goals were added: `fallen` (a building's shield is gone), `knocked` (rival robots knocked out, counting each time), and `hold` (a building that must not fall; the goal fails if it does). Only the player's robots count against a mission's raw-material budget.
7. **Spill.** On the wide island, a robot that is knocked out loses what it carries (`rules: { spill: true }`). A raid on a courier costs its load. Without this, couriers kept delivering through any raid (balance testing of mission 78).

None of these change missions 1–70. Every addition only applies when a world has the new data, so `SIM_VERSION`, `COMPILER_VERSION` and the save schema are unchanged. The golden replays of missions 1–70 and the free level are identical, and children's saves load as before (`test/kept-saves.test.js`).

## Chapter map

| Chapter | Missions | Main learning | Milestone |
| --- | --- | --- | --- |
| 15. One Plan, Many Robots | 71–75 | Team programs, settings, a camp that grows its team, a whole chain by one team | The guard factory: two guards from raw materials |
| 16. Neighbours | 76–80 | Reading the rival's programs, camp shields, holding a place, attacking a building, a camp-against-camp battle | A first test battle won |
| 17. Supply Lines Under Fire | 81–85 | Economy during raids: safe routes, escorts, reinforcements | Hold the middle mine while making guards |
| 18. Counting and Choosing | 86–90 | Sensors for strategy: how many, how strong; attacking together | A test battle against a rival with its own economy |
| 19. Better Robots | 91–95 | Gold, gears, circuits, improvements: the full six-family economy | A paid improvement used in battle |
| 20. Your Island Strategy | 96–100 | Bootstrap, bottlenecks, investment, full matches | A full match from an empty settlement |

## Built: chapter 15, One Plan, Many Robots (71–75)

Peaceful, on the west land. Programs shared by a team; settings.

**71. The Wide Island.** Robo 1–3 are the Wood team and all run one program, which the child writes once: wood from the grove to the sawmill. Goal: 12 wood delivered. The sawmill is background support. New: the island and the shared program. As built, the reference takes 131 steps.

**72. My Source, My Destination.** The Carriers share one program. Robo 1 and Robo 2 come with settings (grove, wood, sawmill and quarry, stone, workshop), and Robo 3's are empty. The child writes the trip with the setting blocks and chooses Robo 3's route (sawmill, planks, workshop). Goal: 3 kits made. New blocks: `my source`, `my item`, `my destination`, and the Settings tool.

**73. A Team That Grows.** The camp has packs but no planks. The child writes the camp's program (make 4 helpers for the Wood team) and the team's (wood to the sawmill, then planks on to the camp). Each new helper joins the team and helps, so the work speeds up. Goal: 4 helpers made, with a robot limit of 6.

**74. Iron for Everyone.** Four Carriers. Two have routes (ore and water to the smelter), and two don't (charcoal to the smelter, wood to the kiln). The child writes three programs: the Carriers', the kiln's and the smelter's. Goal: 6 iron bars.

**75. The Guard Factory** (milestone). Eight Carriers share one program. Four come with routes, and the child chooses the other four: wood to the kiln, charcoal, water, and iron to the workshop. The child also writes the workshop's job, a kit then a guard, twice. Packs are staged at the workshop; everything else is made from raw materials. Goal: 2 guards made.

## Built: chapter 16, Neighbours (76–80)

The rival appears in the east. Every rival robot and building runs a program the child can read.

**76. Someone Lives in the East.** The rival's helpers bring wood to its sawmill and planks to its camp, and Rival 3 guards the middle mine and repairs when low. Robo 1 must bring 6 iron ore to the smelter and never be hit. There are two ways: the slow home mine, or the middle mine after Guard 1 has dealt with Rival 3. Reading Rival 3's program shows it never chases.

**77. Shield the Camp.** The camp has a shield of 8. Two Raiders advance on it again and again: knocked out, they restart at their own camp. Guard 1 and Guard 2 are the Defenders, with one program. Goal: 3 rival robots knocked out while the camp holds. Balance testing found the lesson: guarding the camp wins, and guarding the north bridge loses the camp, because a raider that walks past a guard isn't stopped. Advancing on the rival also wins, by meeting the raiders on the way.

**78. Hold the Middle Mine.** Two Keepers hold the middle mine and a third comes later. Robo 1 and Robo 2 fetch ore there (background), and lose their loads whenever they are knocked out. The Squad, three guards with one program, must take the mine and hold it. Goal: 8 ore at the smelter. Without the Squad, the ore never arrives.

**79. The Outpost.** A rival watchtower in the middle land, with a shield of 10, protected by two Keepers. The Squad's program must Advance: guarding the outpost never brings it down. Goal: the outpost falls. Both an attack that repairs and one that doesn't win.

**80. Two Camps** (milestone). Camp against camp: the player's shield is 10 and the rival's 8. The rival keeps two Keepers at home, sends a Raider, and its workshop makes two more over time. The player has three guards and a workshop that can pay for two more. The child writes the Squad's, the Defenders' and the workshop's programs, and decides who attacks. Goal: the rival camp falls and the player's camp holds. As balanced, attacking with every guard, including the two new ones, wins, either at once or after a short wait. Three attackers with two at home does not win, and nor does an attack whose guards walk home to repair. The rival's camp is about 56 cells away, so the walk home takes longer than a reboot, and the squad trickles away one guard at a time. The hints lead there; playtesting must say whether children find it.

## Proposed: chapters 17–20 (81–100)

Each chapter adds at most one engine feature. Shared rule settled first: what the new sensor or recipe reads, and how it fits the clock.

### Chapter 17, Supply Lines Under Fire (81–85)

The economy keeps running while the rival raids it. New: guards get settings, so `guard my destination` lets one squad program protect different places.

- **81. Danger on the Road.** Couriers on a long route through the middle, with Raiders crossing it. Couriers use “opponent near” between trips to wait or go home. Because of spill, every caught courier loses its load. Goal: a delivery count.
- **82. Two Bridges.** Raiders come by the north and the south bridge, as their programs say. Two guards, one program, `guard my destination`, each with its own bridge. Goal: rival robots knocked out while the camp holds.
- **83. Reinforcements.** The workshop makes guards from a running chain (iron, kits, packs) while waves come. Goal: knocked out N, camp holds.
- **84. Escort.** The Squad clears and holds the bridge end of a long ore route while the Carriers work. Goal: iron made.
- **85. Hold the Middle** (milestone). The full economy from 75, the middle mine contested for the whole mission, and a guard target. Goal: guards made.

### Chapter 18, Counting and Choosing (86–90)

Decisions from numbers. New sensors, all read when the program reaches them: how many robots a team has, and a building's shield.

- **86. How Many Guards?** The workshop makes guards until the Squad has 4, counting those being made.
- **87. Wait for the Squad.** The Squad gathers at the flag until it has 3, then attacks together. This makes the lesson of mission 80 explicit.
- **88. Call for Help.** Defenders go out to meet raiders, and come back when the camp's shield drops below half.
- **89. The Rival Grows.** The rival's camp and workshop make robots from its own economy, which the child can read. The child must out-produce it.
- **90. A Real Test Battle** (milestone). Both sides with an economy, from a small start. Goal: the rival camp falls.

### Chapter 19, Better Robots (91–95)

The full six-family economy (v2's chapter 15–16 content, rebuilt as projects). New: gold ore (in the middle and the east), the smelter's gold recipe, the forge (gears), the electronics lab (circuits), and the workshop's one-time improvements (bigger baskets, stronger shields; v2 §11).

- **91. Gold in the Middle.** Gold ore from the middle land to a gold bar.
- **92. Give Both Metals a Turn.** Repair a smelter program that blocks iron while it waits for gold.
- **93. Gears and Circuits.** Forge and lab chains.
- **94. Bigger Baskets.** Pay for the improvement, then see every helper carry three.
- **95. Stronger Shields** (milestone). An improvement bought, then used in a battle.

### Chapter 20, Your Island Strategy (96–100)

Full matches. The rival has an economy, a defence and an attack plan, all readable.

- **96. From Camp to Factory.** Bootstrap from the skirmish starter stock, with no attacks: build, place and program a chain.
- **97. Find the Bottleneck.** A faulty full settlement under light raids.
- **98. Invest or Grow?** Improvement or more guards: both can win.
- **99. The Rival Attacks First.** Defend, recover, then counter.
- **100. Your Island, Your Strategy.** A full match from a small start. Any winning mix counts.

## Testing and balance

- `npm run verify:missions` plays every reference and checks that the starter programs alone don't win. Battle missions also need a stable outcome: the reference wins, and the obvious wrong plan (the mission's lesson) doesn't. For 77–80 these alternatives were played headlessly while tuning, and the results are recorded on the cards above.
- `test/rival.test.js` covers the rules above. `e2e/campaign.spec.js` plays mission 80 in the browser and checks that the rival's program opens read-only.
- Open questions for playtesting: whether chapter 15's settings lesson (72) needs a gentler first step; whether 80's “don't walk home to repair” lesson is findable from the hints; how long children take over a battle; whether the wide island needs a minimap or a “find” button.
