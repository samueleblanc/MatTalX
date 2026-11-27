/*
    Runs in the background: remembers why MatTalX was loaded, and answers the shortcuts
    that work inside the page, converting what the user wrote or suggesting a command.
*/

import { convertInPage } from "./inline.js";
import { completeInPage } from "./inline-completion.js";
import { rememberInstallReason } from "./settings.js";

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
    // Pressing the shortcut is what gives access to the tab, and only to this one
    await inPage(async (toRun, args) => {
        // executeScript takes code rather than a function here, so the function is sent as text
        const code = "(" + toRun.toString() + ").apply(null, " + JSON.stringify(args) + ");";
        const results = await browser.tabs.executeScript(tabs[0].id, {code: code});
        return results[0];
    });
});
