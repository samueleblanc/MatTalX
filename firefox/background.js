/*
    Runs in the background: remembers why MatTalX was loaded, and answers the shortcuts
    that work inside the page, converting what the user wrote or suggesting a command.
*/

import { convertInPage } from "./inline.js";
import { completeInPage } from "./inline-completion.js";
import { rememberInstallReason } from "./settings.js";
import { frameInjector } from "./frames.js";

browser.runtime.onInstalled.addListener((details) => {
    // Keeps why MatTalX was just loaded, which is how the popup knows to say hello or to
    // say what the new version brought. Every update has something to say, a fix included:
    // settings.js keeps the version the update came from with it, and the popup shows the
    // notes of every release above the one the user last read about
    rememberInstallReason(details);
});

browser.runtime.onUpdateAvailable.addListener((details) => {
    // Seems to work fine for Chrome, but requires that for Firefox
    console.log("Updating to version " + details + ". Delete MatTalX and redownload it if it doesn't work.");
    browser.runtime.reload();
});

const shortcuts = {
    "convert_inline" : convertInPage,
    "complete_inline" : completeInPage
};

function popupIsOpen() {
    // The same shortcuts work inside MatTalX itself, on what it holds rather than on the
    // page behind it, so the page is left alone while the popup is there
    try {
        return browser.extension.getViews({type: "popup"}).length > 0;
    } catch (err) {
        return false;
    };
};

browser.commands.onCommand.addListener(async (command) => {
    const inPage = shortcuts[command];
    if (inPage === undefined) {
        return;
    };
    if (popupIsOpen()) {
        return;
    };
    const tabs = await browser.tabs.query({active: true, currentWindow: true});
    if (tabs.length === 0) {
        return;
    };
    // Pressing the shortcut is what gives access to the tab, and only to this one, frames
    // inside it included. frames.js finds the frame the user is writing in, and this only
    // has to know how to run something in one, or in all
    const tabId = tabs[0].id;
    await inPage(frameInjector(async (frameId, toRun, args) => {
        // executeScript takes code rather than a function here, so the function is sent as text
        const call = "(" + toRun.toString() + ").apply(null, " + JSON.stringify(args) + ")";
        // Frames made by the page itself, such as the editing area of TinyMCE or CKEditor,
        // have no address of their own and are left out unless asked for
        if (frameId === null) {
            // Every frame says which one it is, which executeScript doesn't say for it
            // (getFrameId arrived in Firefox 96; without it, the top frame is used as before)
            const code = "(() => { let frameId = null; try { frameId = browser.runtime.getFrameId(window); } " +
                "catch (err) {}; return {frameId: frameId, result: " + call + "}; })();";
            const results = await browser.tabs.executeScript(tabId,
                {code: code, allFrames: true, matchAboutBlank: true});
            return results.filter((result) => result);
        };
        const results = await browser.tabs.executeScript(tabId,
            {code: call + ";", frameId: frameId, matchAboutBlank: true});
        return [{frameId: frameId, result: results[0]}];
    }));
});
