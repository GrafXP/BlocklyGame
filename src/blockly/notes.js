import * as Blockly from "blockly/core";
import { blockContext } from "./fields.js";

// A note on a block, of what it reads on the island, so its meaning shows
// (decided 7 December 2026: children asked “farm needs water” of a farm with
// room on its shelf and no order, and couldn't see why it never held). The
// Needs block has a third row, under its item: the building's order of it,
// “order: 1”, or “no order”, when it's never true. It follows the block's
// choices and the island its editor shows (fields.js, the choice context); a
// block in the toolbox, or in an editor with no island, has none.
//
// The note is a label, which a program's JSON never holds, set with events off:
// it's no change to the program, nor a step to undo.

// The words of `block`'s note, or "" for none.
function orderNote(block) {
  if (block.isInFlyout) return "";
  const world = blockContext(block)?.world;
  const place = world && [...world.entities, ...world.nodes].find((t) => t.id === block.getFieldValue("PLACE"));
  if (!place) return "";
  const n = place.order?.[block.getFieldValue("ITEM")] ?? 0;
  return n ? Blockly.Msg.SENSE_NEEDS_ORDER.replace("%1", String(n)) : Blockly.Msg.SENSE_NEEDS_NO_ORDER;
}

// Shows `text` as `block`'s note, a row of its own, or takes the row away.
function showNote(block, text, kind) {
  const field = block.getField("NOTE");
  if (!text) {
    if (field) block.removeInput("NOTE");
  } else if (!field) {
    block.appendDummyInput("NOTE").appendField(new Blockly.FieldLabel(text, `block-note ${kind}`), "NOTE");
  } else if (field.getValue() !== text) {
    Blockly.Events.disable();
    try {
      field.setValue(text);
      field.setClass(`block-note ${kind}`);
    } finally {
      Blockly.Events.enable();
    }
  } else return;
  if (block.rendered) block.queueRender();
}

let registered = false;
export function registerNotes() {
  if (registered) return;
  registered = true;
  Blockly.Extensions.register("order_note", function () {
    const update = () => {
      if (this.isDisposed()) return;
      const text = orderNote(this);
      showNote(this, text, text === Blockly.Msg.SENSE_NEEDS_NO_ORDER ? "none" : "order");
    };
    this.setOnChange(update);
  });
}
