/*
    Checks that the shortcut finds the box the user is writing in, inside a frame or a
    shadow root, and runs everything there.

    probeFrame(), installPageHelpers() and readTarget() run in the page, so they are given
    a stand-in for one here: only what they ask for is answered. Which frames the browser
    lets MatTalX into is the browser's business, and is only pretended here.
*/

import test from "node:test";
import assert from "node:assert/strict";
import { probeFrame, pickFrame, frameInjector, installPageHelpers, unreachableMessage } from "../common/frames.js";
import { readTarget, writeBack, showMessage } from "../common/inline.js";
import { readCaret } from "../common/inline-completion.js";

function field(value) {
    return {tagName: "TEXTAREA", type: "textarea", value: value, selectionStart: 0, selectionEnd: 0};
};

// An element holding a shadow root, with 'inside' focused in it
function host(inside, {closed = false} = {}) {
    const root = {activeElement: inside, host: null};
    const element = {tagName: "MY-EDITOR", isContentEditable: false};
    root.host = element;
    if (closed) {
        element.shadowRoot = null;
        element.hidden = root;   // only an extension gets to it
    } else {
        element.shadowRoot = root;
    };
    if (inside) {
        inside.getRootNode = () => root;
    };
    return {element, root};
};

function frame({active = null, focused = true, depth = 0, selection = null} = {}) {
    // The window and document of one frame. 'depth' is how many frames hold this one
    const top = {};
    let at = top;
    for (let i = 0; i < depth; i += 1) {
        at = {parent: at, top: top};
    };
    top.top = top;
    top.parent = top;
    const win = at;
    win.getSelection = () => selection;
    global.window = win;
    global.document = {activeElement: active, hasFocus: () => focused};
    delete global.chrome;
    return win;
};

test("the frame the user is writing in is the one everything runs in", () => {
    const where = pickFrame([
        {frameId: 0, result: {focused: true, onFrame: true, depth: 0}},
        {frameId: 7, result: {focused: false, onFrame: false, depth: 1}},
        {frameId: 9, result: {focused: true, onFrame: false, depth: 1}}
    ]);
    assert.deepEqual(where, {frameId: 9});
});

test("a frame inside a frame is found, not the one around it", () => {
    const where = pickFrame([
        {frameId: 0, result: {focused: true, onFrame: true, depth: 0}},
        {frameId: 3, result: {focused: true, onFrame: true, depth: 1}},
        {frameId: 5, result: {focused: true, onFrame: false, depth: 2}}
    ]);
    assert.deepEqual(where, {frameId: 5});
});

test("a page with no frame in use is the top frame, as always", () => {
    const where = pickFrame([
        {frameId: 0, result: {focused: true, onFrame: false, depth: 0}},
        {frameId: 4, result: {focused: false, onFrame: false, depth: 1}}
    ]);
    assert.deepEqual(where, {frameId: 0});
});

test("a box in a frame MatTalX was not let into is said to be out of reach", () => {
    // Chrome leaves out the frames from another site: only the page around it answers
    const where = pickFrame([{frameId: 0, result: {focused: true, onFrame: true, depth: 0}}]);
    assert.deepEqual(where, {unreachable: true});
});

test("frames that could not say which they are fall back on the top one", () => {
    // Firefox before 96 has no getFrameId, so nothing can be told apart
    const where = pickFrame([{frameId: null, result: {focused: true, onFrame: false, depth: 1}}]);
    assert.deepEqual(where, {frameId: 0});
    assert.deepEqual(pickFrame([]), {frameId: 0});
});

test("the probe sees through a frame and says how deep it is", () => {
    frame({active: {tagName: "IFRAME"}});
    assert.deepEqual(probeFrame(), {focused: true, onFrame: true, depth: 0});
    frame({active: field("x"), depth: 2});
    assert.deepEqual(probeFrame(), {focused: true, onFrame: false, depth: 2});
});

test("the probe goes into shadow roots, open or closed", () => {
    // A frame inside a shadow root is still a frame the user is writing in
    const open = host({tagName: "IFRAME"});
    frame({active: open.element});
    assert.equal(probeFrame().onFrame, true);

    const closed = host({tagName: "IFRAME"}, {closed: true});
    frame({active: closed.element});
    assert.equal(probeFrame().onFrame, false, "a closed root can't be seen without help");
    global.chrome = {dom: {openOrClosedShadowRoot: (element) => element.hidden}};
    assert.equal(probeFrame().onFrame, true, "Chrome hands it to extensions");
    delete global.chrome;
    Object.defineProperty(closed.element, "openOrClosedShadowRoot", {get() { return this.hidden; }});
    assert.equal(probeFrame().onFrame, true, "and so does Firefox");
});

function browser({reports, failAll = false}) {
    // What background.js gives frameInjector: runs a function in one frame or in all
    const calls = [];
    const run = async (frameId, func, args) => {
        calls.push({frameId: frameId, name: func.name, args: args});
        if (frameId === null) {
            if (failAll) {
                throw new Error("a frame said no");
            };
            return reports;
        };
        return [{frameId: frameId, result: func.name + "@" + frameId}];
    };
    return {calls, run};
};

test("everything runs in the frame found, and messages in the top one", async () => {
    const tab = browser({reports: [
        {frameId: 0, result: {focused: true, onFrame: true, depth: 0}},
        {frameId: 6, result: {focused: true, onFrame: false, depth: 1}}
    ]});
    const inject = frameInjector(tab.run);
    assert.equal(await inject(readTarget, []), "readTarget@6");
    assert.equal(await inject(showMessage, ["Converted"]), "showMessage@0");
    assert.equal(await inject(writeBack, ["x", "field", true]), "writeBack@6");
    assert.deepEqual(tab.calls.map((c) => c.name + "@" + c.frameId),
        ["probeFrame@null", "installPageHelpers@6", "readTarget@6", "showMessage@0", "writeBack@6"],
        "the frames are asked once, and the helpers go in before anything else");
});

test("a box out of reach is told about once, and nothing else is run", async () => {
    const tab = browser({reports: [{frameId: 0, result: {focused: true, onFrame: true, depth: 0}}]});
    const inject = frameInjector(tab.run);
    assert.equal(await inject(readTarget, []), null);
    assert.equal(await inject(readTarget, []), null);
    const shown = tab.calls.filter((c) => c.name === "showMessage");
    assert.equal(shown.length, 1);
    assert.deepEqual(shown[0].args, [unreachableMessage]);
    assert.ok(!tab.calls.some((c) => c.name === "readTarget"), "nothing should run in the page around it");
});

test("a tab whose frames can't all be asked is handled as before, in the top frame", async () => {
    const tab = browser({reports: [], failAll: true});
    const inject = frameInjector(tab.run);
    assert.equal(await inject(readTarget, []), "readTarget@0");
});

test("a text box inside a shadow root is read", () => {
    const box = field("$\\alpha$");
    const shadow = host(box);
    frame({active: shadow.element});
    assert.equal(readTarget().kind, "clipboard", "without the helpers, the box can't be seen");
    installPageHelpers();
    const target = readTarget();
    assert.equal(target.kind, "field");
    assert.equal(target.text, "$\\alpha$");
});

test("a text box in shadow roots inside shadow roots is read", () => {
    const box = field("$\\beta$");
    const inner = host(box);
    const outer = host(inner.element, {closed: true});
    frame({active: outer.element});
    Object.defineProperty(outer.element, "openOrClosedShadowRoot", {get() { return this.hidden; }});
    installPageHelpers();
    assert.equal(readTarget().text, "$\\beta$");
    assert.equal(readCaret().text, "$\\beta$", "the suggestions see it too");
});

test("the selection inside a shadow root is read where it really is", () => {
    // From outside, the browser says the selection is on the host; getComposedRanges
    // is what says which text inside it
    const node = {nodeType: 3, textContent: "\\alp"};
    const editor = {tagName: "DIV", isContentEditable: true};
    const shadow = host(editor);
    node.getRootNode = () => shadow.root;
    const page = {
        direction: "forward",
        getComposedRanges(options) {
            assert.deepEqual(options.shadowRoots, [shadow.root]);
            return [{startContainer: node, startOffset: 4, endContainer: node, endOffset: 4, collapsed: true}];
        },
        anchorNode: shadow.element,   // what it says from outside
        anchorOffset: 0
    };
    frame({active: shadow.element, selection: page});
    installPageHelpers();
    const caret = readCaret();
    assert.equal(caret.editable, true);
    assert.equal(caret.text, "\\alp");
    assert.equal(caret.caret, 4);
});

test("a selection made backwards is anchored where it started", () => {
    const start = {nodeType: 3, textContent: "ab"};
    const end = {nodeType: 3, textContent: "cd"};
    const editor = {tagName: "DIV"};
    const shadow = host(editor);
    const page = {
        direction: "backward",
        getComposedRanges: () => [{startContainer: start, startOffset: 1, endContainer: end, endOffset: 2, collapsed: false}]
    };
    frame({active: shadow.element, selection: page});
    installPageHelpers();
    const selection = window.mattalxPage.selection(editor);
    assert.equal(selection.anchorNode, end);
    assert.equal(selection.anchorOffset, 2);
    assert.equal(selection.isCollapsed, false);
});

test("outside any shadow root, the page's own selection is used", () => {
    const page = {name: "the page's selection"};
    const box = field("x");
    box.getRootNode = () => global.document;
    frame({active: box, selection: page});
    installPageHelpers();
    assert.equal(window.mattalxPage.selection(box), page);
});
