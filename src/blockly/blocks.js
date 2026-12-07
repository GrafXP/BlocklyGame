import { ICONS } from "./icons.js";

// The game's own blocks, as Blockly JSON definitions. Their words are message
// references (%{BKY_…}, src/i18n/en/blocks.js), so a block's definition is the
// same in every language, and so are the stable ids its dropdowns store (grove,
// wood): only their labels are translated. The compiler reads the dropdowns'
// ids from here too (src/programming/compiler.js), so a program can hold only
// what its blocks offer.
//
// A dropdown of type "field_choice" offers what makes sense where the block is
// used (PLAN.md §7, valid-target dropdowns): the places on the island, what the
// building being programmed can make. Its `choices` names the list
// (src/blockly/choices.js); its `options` are every value it can hold, which the
// compiler checks against, and what it offers where there's no island to ask,
// as in the editor lab (src/blockly/fields.js).
//
// Styles name a colour family (src/blockly/treatments.js), not a colour, so each
// visual treatment colours every block.
//
// Variables, routines and Set, Change and Get are Blockly's own blocks
// (variables_set, math_change, variables_get, procedures_defnoreturn,
// procedures_callnoreturn), worded by Blockly's catalogue and the game's
// overrides (src/i18n/*/blockly.js); the messages' Send and Wait For are the
// game's, below.
//
// A robot action's place or item is an input, not a dropdown of its own (PLAN.md
// §5, §7): it holds a value block. Its shadow, a place or an item chosen from a
// dropdown, is there from the start, like the number in a new Repeat, and a
// setting such as “my destination” plugs in over it, so one program can do each
// robot's own job. Values have a type, as Blockly checks them: "Place" or
// "Item".

const icon = (name) => ({ type: "field_image", src: ICONS[name], width: 24, height: 24, alt: "" });

export const PLACES = [
  ["%{BKY_PLACE_GROVE}", "grove"],
  ["%{BKY_PLACE_SAWMILL}", "sawmill"],
  ["%{BKY_PLACE_SITE}", "site"],
  ["%{BKY_PLACE_DEPOT}", "depot"],
  ["%{BKY_PLACE_CAMP}", "camp"],
  ["%{BKY_PLACE_QUARRY}", "quarry"],
  ["%{BKY_PLACE_WORKSHOP}", "workshop"],
  ["%{BKY_PLACE_SPRING}", "spring"],
  ["%{BKY_PLACE_BERRIES}", "berries"],
  ["%{BKY_PLACE_WELL}", "well"],
  ["%{BKY_PLACE_FARM}", "farm"],
  ["%{BKY_PLACE_STATION}", "station"],
  ["%{BKY_PLACE_STONECUTTER}", "stonecutter"],
  ["%{BKY_PLACE_KILN}", "kiln"],
  ["%{BKY_PLACE_SMELTER}", "smelter"],
  ["%{BKY_PLACE_MINE}", "mine"],
  ["%{BKY_PLACE_FLAG}", "flag"],
  ["%{BKY_PLACE_CROSSING}", "crossing"],
  ["%{BKY_PLACE_LANDING}", "landing"],
  // The wide island's (src/content/missions/wide.js): the bridges' west ends,
  // the middle mine, and the rival's places.
  ["%{BKY_PLACE_NBRIDGE}", "nbridge"],
  ["%{BKY_PLACE_SBRIDGE}", "sbridge"],
  ["%{BKY_PLACE_MIDMINE}", "midmine"],
  ["%{BKY_PLACE_OUTPOST}", "outpost"],
  ["%{BKY_PLACE_RIVAL}", "rival"],
  ["%{BKY_PLACE_RIVALSAWMILL}", "rival-sawmill"],
  ["%{BKY_PLACE_RIVALWORKSHOP}", "rival-workshop"],
  ["%{BKY_PLACE_RIVALGROVE}", "rival-grove"],
  ["%{BKY_PLACE_RIVALMINE}", "rival-mine"],
];
// Every item (src/sim/entities.js, ITEMS), as dropdowns list them: what's
// found, then what's made. On an island, a dropdown offers only those found or
// made there (src/blockly/choices.js, items).
export const ITEM_CHOICES = [
  ["%{BKY_ITEM_WOOD}", "wood"],
  ["%{BKY_ITEM_STONE}", "stone"],
  ["%{BKY_ITEM_WATER}", "water"],
  ["%{BKY_ITEM_FOOD}", "food"],
  ["%{BKY_ITEM_IRONORE}", "ironOre"],
  ["%{BKY_ITEM_PLANK}", "plank"],
  ["%{BKY_ITEM_KIT}", "kit"],
  ["%{BKY_ITEM_PACK}", "pack"],
  ["%{BKY_ITEM_BLOCK}", "block"],
  ["%{BKY_ITEM_CHARCOAL}", "charcoal"],
  ["%{BKY_ITEM_IRON}", "iron"],
];
// What buildings make: each has a recipe of the same name (src/sim/recipes.js).
export const MADE = ITEM_CHOICES.filter(([, item]) => ["plank", "kit", "water", "food", "pack", "block", "charcoal", "iron"].includes(item));
export const BLUEPRINTS = [
  ["%{BKY_BLUEPRINT_BRIDGE}", "bridge"],
  ["%{BKY_BLUEPRINT_WORKSHOP}", "workshop"],
  ["%{BKY_BLUEPRINT_SMELTER}", "smelter"],
];
// The messages there are (src/sim/messages.js, MESSAGES), in the same order.
export const MESSAGE_CHOICES = [
  ["%{BKY_MESSAGE_PLANKREADY}", "plankReady"],
  ["%{BKY_MESSAGE_KITREADY}", "kitReady"],
  ["%{BKY_MESSAGE_WOODPLEASE}", "woodPlease"],
  ["%{BKY_MESSAGE_PLANKPLEASE}", "plankPlease"],
  ["%{BKY_MESSAGE_STONEPLEASE}", "stonePlease"],
  ["%{BKY_MESSAGE_STONEDELIVERED}", "stoneDelivered"],
  ["%{BKY_MESSAGE_GO}", "go"],
];
// The teams a new robot can be made for: the island's own (src/blockly/
// choices.js, teams); these where there's none.
export const TEAMS = [
  ["%{BKY_TEAM_WOOD}", "wood-team"],
  ["%{BKY_TEAM_PLANK}", "plank-team"],
  ["%{BKY_TEAM_STONE}", "stone-team"],
  ["%{BKY_TEAM_DEFENDERS}", "defenders"],
];
// The robots a building can make, each with its recipe (src/sim/recipes.js):
// the camp makes helpers, the workshop guards.
export const ROBOTS = [
  ["%{BKY_NEW_HELPER}", "helper"],
  ["%{BKY_NEW_GUARD}", "guard"],
];
// Who a message can go to: the island's robots and buildings. On an island,
// its own (src/blockly/choices.js, recipients); these where there's none.
export const RECIPIENTS = [
  ["%{BKY_ROBO_1}", "r1"],
  ["%{BKY_ROBO_2}", "r2"],
  ["%{BKY_ROBO_3}", "r3"],
  ...PLACES.filter(([, id]) => !["grove", "quarry", "spring", "berries", "mine", "flag", "crossing", "landing", "nbridge", "sbridge", "midmine", "rival-grove", "rival-mine"].includes(id)),
];

// The value block each action's input starts with, as its shadow: the input's
// name, the block's type, and its field.
export const SHADOWS = {
  robot_go_to: { input: "PLACE", type: "value_place", field: "PLACE" },
  robot_pick_up: { input: "ITEM", type: "value_item", field: "ITEM" },
  robot_advance: { input: "PLACE", type: "value_place", field: "PLACE" },
  robot_guard: { input: "PLACE", type: "value_place", field: "PLACE" },
};

// The setting blocks, each reading one of a robot's settings (src/sim/
// entities.js, SETTINGS), and the type of value it gives.
export const SETTING_BLOCKS = {
  setting_source: { slot: "source", output: "Place" },
  setting_item: { slot: "item", output: "Item" },
  setting_destination: { slot: "destination", output: "Place" },
};

export const BLOCKS = [
  {
    type: "island_when_started",
    message0: "%{BKY_ISLAND_WHEN_STARTED}",
    args0: [icon("start")],
    nextStatement: null,
    style: "entry_blocks",
    tooltip: "%{BKY_ISLAND_WHEN_STARTED_TOOLTIP}",
  },
  {
    type: "robot_go_to",
    message0: "%{BKY_ROBOT_GO_TO}",
    args0: [icon("go"), { type: "input_value", name: "PLACE", check: "Place" }],
    inputsInline: true,
    previousStatement: null,
    nextStatement: null,
    style: "robot_blocks",
    tooltip: "%{BKY_ROBOT_GO_TO_TOOLTIP}",
  },
  {
    type: "robot_pick_up",
    message0: "%{BKY_ROBOT_PICK_UP}",
    args0: [icon("pickUp"), { type: "input_value", name: "ITEM", check: "Item" }],
    inputsInline: true,
    previousStatement: null,
    nextStatement: null,
    style: "robot_blocks",
    tooltip: "%{BKY_ROBOT_PICK_UP_TOOLTIP}",
  },
  {
    type: "robot_unload",
    message0: "%{BKY_ROBOT_UNLOAD}",
    args0: [icon("unload")],
    previousStatement: null,
    nextStatement: null,
    style: "robot_blocks",
    tooltip: "%{BKY_ROBOT_UNLOAD_TOOLTIP}",
  },
  // Supply (src/sim/supply.js): one delivery of what a building's order still
  // needs, from the places in it, each a “from” block, in their order.
  {
    type: "robot_supply",
    message0: "%{BKY_ROBOT_SUPPLY}",
    args0: [icon("supply"), { type: "field_choice", name: "PLACE", options: PLACES, choices: "buildings" }],
    message1: "%1",
    args1: [{ type: "input_statement", name: "FROM", check: "Source" }],
    previousStatement: null,
    nextStatement: null,
    style: "robot_blocks",
    tooltip: "%{BKY_ROBOT_SUPPLY_TOOLTIP}",
  },
  {
    type: "supply_from",
    message0: "%{BKY_SUPPLY_FROM}",
    args0: [{ type: "field_choice", name: "PLACE", options: PLACES, choices: "places" }],
    previousStatement: "Source",
    nextStatement: "Source",
    style: "robot_blocks",
    tooltip: "%{BKY_SUPPLY_FROM_TOOLTIP}",
  },
  // A guard's short actions (src/sim/combat.js): Advance toward a place, a few
  // cells of the way or a pulse at an opponent near; Guard a place, staying
  // there and sending pulses at opponents near it. Each then lets the next
  // block run. Go Home and Repair is any robot's: the walk to the camp, and
  // its shield made whole there.
  {
    type: "robot_advance",
    message0: "%{BKY_ROBOT_ADVANCE}",
    args0: [icon("advance"), { type: "input_value", name: "PLACE", check: "Place" }],
    inputsInline: true,
    previousStatement: null,
    nextStatement: null,
    style: "robot_blocks",
    tooltip: "%{BKY_ROBOT_ADVANCE_TOOLTIP}",
  },
  {
    type: "robot_guard",
    message0: "%{BKY_ROBOT_GUARD}",
    args0: [icon("guard"), { type: "input_value", name: "PLACE", check: "Place" }],
    inputsInline: true,
    previousStatement: null,
    nextStatement: null,
    style: "robot_blocks",
    tooltip: "%{BKY_ROBOT_GUARD_TOOLTIP}",
  },
  {
    type: "robot_repair",
    message0: "%{BKY_ROBOT_REPAIR}",
    args0: [icon("repair")],
    previousStatement: null,
    nextStatement: null,
    style: "robot_blocks",
    tooltip: "%{BKY_ROBOT_REPAIR_TOOLTIP}",
  },
  {
    type: "building_make",
    message0: "%{BKY_BUILDING_MAKE}",
    args0: [icon("make"), { type: "field_choice", name: "ITEM", options: MADE, choices: "makes" }],
    previousStatement: null,
    nextStatement: null,
    style: "building_blocks",
    tooltip: "%{BKY_BUILDING_MAKE_TOOLTIP}",
  },
  {
    type: "building_build",
    message0: "%{BKY_BUILDING_BUILD}",
    args0: [icon("build"), { type: "field_choice", name: "BLUEPRINT", options: BLUEPRINTS, choices: "builds" }],
    previousStatement: null,
    nextStatement: null,
    style: "building_blocks",
    tooltip: "%{BKY_BUILDING_BUILD_TOOLTIP}",
  },
  // A building makes a new robot, a helper at the camp or a guard at the
  // workshop, for a team, which gives it its job.
  {
    type: "building_assemble",
    message0: "%{BKY_BUILDING_ASSEMBLE}",
    args0: [icon("assemble"), { type: "field_choice", name: "ROBOT", options: ROBOTS, choices: "robots" }, { type: "field_choice", name: "TEAM", options: TEAMS, choices: "teams" }],
    previousStatement: null,
    nextStatement: null,
    style: "building_blocks",
    tooltip: "%{BKY_BUILDING_ASSEMBLE_TOOLTIP}",
  },
  {
    type: "control_wait_steps",
    message0: "%{BKY_CONTROL_WAIT_STEPS}",
    args0: [icon("wait"), { type: "field_number", name: "STEPS", value: 5, min: 1, max: 999, precision: 1 }],
    previousStatement: null,
    nextStatement: null,
    style: "loop_blocks",
    tooltip: "%{BKY_CONTROL_WAIT_STEPS_TOOLTIP}",
  },
  {
    type: "control_wait_until",
    message0: "%{BKY_CONTROL_WAIT_UNTIL}",
    args0: [icon("until"), { type: "input_value", name: "UNTIL", check: "Boolean" }],
    previousStatement: null,
    nextStatement: null,
    style: "loop_blocks",
    tooltip: "%{BKY_CONTROL_WAIT_UNTIL_TOOLTIP}",
  },
  {
    type: "control_forever",
    message0: "%{BKY_CONTROL_FOREVER}",
    args0: [icon("forever")],
    message1: "%1",
    args1: [{ type: "input_statement", name: "DO" }],
    previousStatement: null,
    style: "loop_blocks",
    tooltip: "%{BKY_CONTROL_FOREVER_TOOLTIP}",
  },
  // Messages (src/sim/messages.js): send one to a robot or building, and wait
  // for one to come. Send is two rows, the message and whom it's for, so it
  // fits the toolbox in every language.
  {
    type: "message_send",
    message0: "%{BKY_MESSAGE_SEND}",
    args0: [icon("send"), { type: "field_dropdown", name: "MESSAGE", options: MESSAGE_CHOICES }],
    message1: "%{BKY_MESSAGE_SEND_TO}",
    args1: [{ type: "field_choice", name: "TO", options: RECIPIENTS, choices: "recipients" }],
    previousStatement: null,
    nextStatement: null,
    style: "message_blocks",
    tooltip: "%{BKY_MESSAGE_SEND_TOOLTIP}",
  },
  {
    type: "message_wait",
    message0: "%{BKY_MESSAGE_WAIT}",
    args0: [icon("mail"), { type: "field_dropdown", name: "MESSAGE", options: MESSAGE_CHOICES }],
    previousStatement: null,
    nextStatement: null,
    style: "message_blocks",
    tooltip: "%{BKY_MESSAGE_WAIT_TOOLTIP}",
  },
  {
    type: "sense_stock",
    message0: "%{BKY_SENSE_STOCK}",
    args0: [
      { type: "field_choice", name: "ITEM", options: ITEM_CHOICES, choices: "items" },
      { type: "field_choice", name: "PLACE", options: PLACES, choices: "places" },
    ],
    output: "Number",
    style: "sensing_blocks",
    tooltip: "%{BKY_SENSE_STOCK_TOOLTIP}",
  },
  // Whether a building's order still needs an item, and how much room it has
  // for one (src/sim/supply.js). Each is two rows, so it fits the toolbox in
  // every language: the building and its verb, then the item; the room and
  // the item, then where.
  {
    type: "sense_needs",
    message0: "%{BKY_SENSE_NEEDS}",
    args0: [{ type: "field_choice", name: "PLACE", options: PLACES, choices: "buildings" }],
    message1: "%1",
    args1: [{ type: "field_choice", name: "ITEM", options: ITEM_CHOICES, choices: "items" }],
    output: "Boolean",
    style: "sensing_blocks",
    tooltip: "%{BKY_SENSE_NEEDS_TOOLTIP}",
    // A third row, under the item: the building's order of it, or none
    // (src/blockly/notes.js).
    extensions: ["order_note"],
  },
  {
    type: "sense_space",
    message0: "%{BKY_SENSE_SPACE}",
    args0: [{ type: "field_choice", name: "ITEM", options: ITEM_CHOICES, choices: "items" }],
    message1: "%{BKY_SENSE_SPACE_AT}",
    args1: [{ type: "field_choice", name: "PLACE", options: PLACES, choices: "buildings" }],
    output: "Number",
    style: "sensing_blocks",
    tooltip: "%{BKY_SENSE_SPACE_TOOLTIP}",
  },
  // Whether the building running the program could make an item now: every
  // ingredient there, and room for the whole batch (src/sim/actions.js,
  // shortOf). A building's own condition, so it names no place.
  {
    type: "sense_ready",
    message0: "%{BKY_SENSE_READY}",
    args0: [{ type: "field_choice", name: "ITEM", options: MADE, choices: "makes" }],
    output: "Boolean",
    style: "sensing_blocks",
    tooltip: "%{BKY_SENSE_READY_TOOLTIP}",
  },
  {
    type: "sense_basket",
    message0: "%{BKY_SENSE_BASKET}",
    args0: [],
    output: "Number",
    style: "sensing_blocks",
    tooltip: "%{BKY_SENSE_BASKET_TOOLTIP}",
  },
  // A robot's own conditions, naming no place: its shield half gone or more,
  // and an opponent near it (src/sim/combat.js).
  {
    type: "sense_low",
    message0: "%{BKY_SENSE_LOW}",
    args0: [],
    output: "Boolean",
    style: "sensing_blocks",
    tooltip: "%{BKY_SENSE_LOW_TOOLTIP}",
  },
  {
    type: "sense_danger",
    message0: "%{BKY_SENSE_DANGER}",
    args0: [],
    output: "Boolean",
    style: "sensing_blocks",
    tooltip: "%{BKY_SENSE_DANGER_TOOLTIP}",
  },
  // The values an action's input starts with: a place, an item to pick up.
  // They're the robot's colour, a lighter part of its block.
  {
    type: "value_place",
    message0: "%1",
    args0: [{ type: "field_choice", name: "PLACE", options: PLACES, choices: "places" }],
    output: "Place",
    style: "robot_blocks",
    tooltip: "%{BKY_VALUE_PLACE_TOOLTIP}",
  },
  {
    type: "value_item",
    message0: "%1",
    args0: [{ type: "field_choice", name: "ITEM", options: ITEM_CHOICES, choices: "items" }],
    output: "Item",
    style: "robot_blocks",
    tooltip: "%{BKY_VALUE_ITEM_TOOLTIP}",
  },
  // A robot's settings, read where its program uses them.
  ...Object.entries(SETTING_BLOCKS).map(([type, { output }]) => ({
    type,
    message0: `%{BKY_${type.toUpperCase()}}`,
    args0: [],
    output,
    style: "math_blocks",
    tooltip: `%{BKY_${type.toUpperCase()}_TOOLTIP}`,
  })),
];
