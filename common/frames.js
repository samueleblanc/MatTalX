/*
    Finding the text box the user is writing in, wherever the page put it.

    A page can hold other pages, in frames, and parts of itself that the rest of it can't
    see into, in shadow roots. document.activeElement stops at both: it says "the frame"
    or "the element that holds the shadow root", never the box inside. So before the
    shortcut does anything, every frame of the tab is asked whether the user is writing
    in it, and everything after that runs in the one that is.

    A frame from another site can only be reached in Chrome with a permission MatTalX does
    not ask for. When the user is writing in one of those, they are told so, rather than
    MatTalX converting whatever happens to be selected in the page around it.
*/

"use strict";

import { showMessage } from "./inline.js";

export const unreachableMessage =
    "MatTalX can't reach this box, it belongs to another site. Use the popup (Alt+Shift+M) instead";

export function probeFrame() {
    // Runs in each frame: says whether the user is writing here, and how deep this frame is
    const rootOf = (element) => {
        // A closed shadow root is only handed to extensions, each browser in its own way
        if (element.shadowRoot) {
            return element.shadowRoot;
        };
        try {
            if (element.openOrClosedShadowRoot) {
                return element.openOrClosedShadowRoot;   // Firefox
            };
        } catch (err) {};
        try {
            if ((typeof chrome !== "undefined") && (chrome.dom) && (chrome.dom.openOrClosedShadowRoot)) {
                return chrome.dom.openOrClosedShadowRoot(element);   // Chrome
            };
        } catch (err) {};
        return null;
    };
    let element = document.activeElement;
    while (element) {
        const root = rootOf(element);
        if ((!root) || (!root.activeElement)) {
            break;
        };
        element = root.activeElement;
    };
    let depth = 0;
    try {
        for (let at = window; at !== at.top; at = at.parent) {
            depth += 1;
        };
    } catch (err) {};
    return {
        focused: document.hasFocus(),
        // When the user writes in a frame, the page around it says that frame is focused
        onFrame: (element !== null) && ((element.tagName === "IFRAME") || (element.tagName === "FRAME")),
        depth: depth
    };
};

export function pickFrame(reports) {
    // Out of what every frame said, the one the user is writing in
    // Each report is {frameId, result}, with result what probeFrame() gave back
    const heard = reports.filter((report) => (report) && (report.result) &&
        (typeof report.frameId === "number"));
    const writing = heard.filter((report) => (report.result.focused) && (!report.result.onFrame));
    if (writing.length > 0) {
        // Only one frame has the focus, but a frame holding it also says it has it
        writing.sort((a, b) => b.result.depth - a.result.depth);
        return {frameId: writing[0].frameId};
    };
    // Focused frames that all point further in, and nothing further in that answered:
    // the box is in a frame MatTalX was not let into
    if (heard.some((report) => (report.result.focused) && (report.result.onFrame))) {
        return {unreachable: true};
    };
    // Nothing to go on, which is where MatTalX always looked before
    return {frameId: 0};
};

export function frameInjector(run) {
    // Gives convertInPage() and completeInPage() the 'inject' they expect
    // 'run(frameId, func, args)' runs func in one frame, or in all of them when frameId is
    // null, and gives back [{frameId, result}]: that much is all each browser has to say
    let where = null;

    async function choose() {
        if (where !== null) {
            return where;
        };
        let reports = [];
        try {
            reports = await run(null, probeFrame, []);
        } catch (err) {
            reports = [];   // A frame refused, so this falls back on the top one
        };
        where = pickFrame(reports || []);
        if (where.frameId !== undefined) {
            try {
                await run(where.frameId, installPageHelpers, []);
            } catch (err) {};
        };
        return where;
    };

    const first = (results) => ((results) && (results.length > 0)) ? results[0].result : undefined;

    return async (toRun, args) => {
        // What MatTalX has to say goes in the corner of the page itself, never in a frame,
        // which can be too small to show it
        if (toRun === showMessage) {
            return first(await run(0, toRun, args));
        };
        const at = await choose();
        if (at.unreachable) {
            if (!at.told) {
                at.told = true;
                await run(0, showMessage, [unreachableMessage]);
            };
            return null;
        };
        return first(await run(at.frameId, toRun, args));
    };
};

export function installPageHelpers() {
    // Runs in the frame the user is writing in, before anything else does: leaves there
    // the two things every function sent to the page needs and that the page alone doesn't
    // answer properly once a shadow root is involved. It lives in the extension's own view
    // of the page, which the page's scripts can't see or change
    const rootOf = (element) => {
        if (element.shadowRoot) {
            return element.shadowRoot;
        };
        try {
            if (element.openOrClosedShadowRoot) {
                return element.openOrClosedShadowRoot;   // Firefox
            };
        } catch (err) {};
        try {
            if ((typeof chrome !== "undefined") && (chrome.dom) && (chrome.dom.openOrClosedShadowRoot)) {
                return chrome.dom.openOrClosedShadowRoot(element);   // Chrome
            };
        } catch (err) {};
        return null;
    };

    function activeElement() {
        // The element the user is writing in, inside every shadow root on the way to it
        let element = document.activeElement;
        while (element) {
            const root = rootOf(element);
            if ((!root) || (!root.activeElement)) {
                break;
            };
            element = root.activeElement;
        };
        return element;
    };

    function selection(node) {
        // The page's selection, as seen from inside the shadow root that 'node' is in.
        // From outside, the browser says the selection is on the element holding the
        // root, and never which text inside it
        const page = window.getSelection();
        const root = ((node) && (node.getRootNode)) ? node.getRootNode() : null;
        if ((!page) || (!root) || (root === document) || (!root.host)) {
            return page;
        };
        if (typeof page.getComposedRanges === "function") {
            // The standard way, which gives the real places. Safari 17 took the roots one
            // by one rather than in a dictionary
            const ranges = () => {
                try {
                    return page.getComposedRanges({shadowRoots: [root]});
                } catch (err) {};
                try {
                    return page.getComposedRanges(root);
                } catch (err) {};
                return [];
            };
            const backward = () => (page.direction === "backward");
            return {
                get rangeCount() { return ranges().length; },
                get isCollapsed() {
                    const range = ranges()[0];
                    return (!range) || (range.collapsed);
                },
                get anchorNode() {
                    const range = ranges()[0];
                    return (!range) ? null : (backward()) ? range.endContainer : range.startContainer;
                },
                get anchorOffset() {
                    const range = ranges()[0];
                    return (!range) ? 0 : (backward()) ? range.endOffset : range.startOffset;
                },
                getRangeAt(index) {
                    const found = ranges()[index];
                    const range = document.createRange();
                    range.setStart(found.startContainer, found.startOffset);
                    range.setEnd(found.endContainer, found.endOffset);
                    return range;
                },
                removeAllRanges() { page.removeAllRanges(); },
                addRange(range) {
                    page.setBaseAndExtent(range.startContainer, range.startOffset,
                                          range.endContainer, range.endOffset);
                },
                toString() { return page.toString(); }
            };
        };
        if (typeof root.getSelection === "function") {
            // Chrome's older way, before getComposedRanges
            try {
                const own = root.getSelection();
                if (own) {
                    return own;
                };
            } catch (err) {};
        };
        return page;
    };

    window.mattalxPage = {activeElement: activeElement, selection: selection};
    return true;
};
