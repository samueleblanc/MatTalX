/*
    Runs in the background: remembers why MatTalX was loaded, and answers the shortcuts
    that work inside the page, converting what the user wrote or suggesting a command.
*/

import { convertInPage } from "./inline.js";
import { completeInPage } from "./inline-completion.js";
import { rememberInstallReason } from "./settings.js";
import { frameInjector } from "./frames.js";

chrome.runtime.onInstalled.addListener((details) => {
    // Keeps why MatTalX was just loaded, which is how the popup knows to say hello or to
    // say what the new version brought. Every update has something to say, a fix included:
    // settings.js keeps the version the update came from with it, and the popup shows the
    // notes of every release above the one the user last read about
    rememberInstallReason(details);
});

const shortcuts = {
    "convert_inline" : convertInPage,
    "complete_inline" : completeInPage
};

async function popupIsOpen() {
    // The same shortcuts work inside MatTalX itself, on what it holds rather than on the
    // page behind it, so the page is left alone while the popup is there
    try {
        const contexts = await chrome.runtime.getContexts({contextTypes: ["POPUP"]});
        return contexts.length > 0;
    } catch (err) {
        // getContexts arrived in Chrome 116, and an older one just keeps the old behaviour
        return false;
    };
};

chrome.commands.onCommand.addListener(async (command) => {
    const inPage = shortcuts[command];
    if (inPage === undefined) {
        return;
    };
    if (await popupIsOpen()) {
        return;
    };
    const tabs = await chrome.tabs.query({active: true, currentWindow: true});
    if (tabs.length === 0) {
        return;
    };
    // Pressing the shortcut is what gives access to the tab, and only to this one: to the
    // page and to the frames inside it from the same site. frames.js finds the frame the
    // user is writing in, and this only has to know how to run something in one, or in all
    const tabId = tabs[0].id;
    await inPage(frameInjector(async (frameId, toRun, args) => {
        const target = (frameId === null) ? {tabId: tabId, allFrames: true} :
                                            {tabId: tabId, frameIds: [frameId]};
        return chrome.scripting.executeScript({target: target, func: toRun, args: args});
    }));
});
