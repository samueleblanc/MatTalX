/*
    Checks how the settings are read, written and turned into what convert() expects
*/

import test from "node:test";
import assert from "node:assert/strict";
import {
    defaultSettings,
    loadSettings,
    saveSettings,
    conversionSettings,
    installReason,
    rememberInstallReason,
    updatedFrom,
    notesSeen,
    rememberNotesSeen,
    forgetInstallReason,
    useStorage,
    isShortcut
} from "../common/settings.js";

function fakeStorage(content = {}) {
    // Behaves like storage.sync and storage.local do in the browser
    const stored = {...content};
    return {
        stored,
        get(keys, callback) {
            const found = {};
            for (const key of (Array.isArray(keys) ? keys : [keys])) {
                if (key in stored) found[key] = stored[key];
            };
            callback(found);
        },
        set(values, callback) { Object.assign(stored, values); callback && callback(); },
        remove(keys, callback) {
            for (const key of (Array.isArray(keys) ? keys : [keys])) { delete stored[key]; };
            callback && callback();
        }
    };
};

test("nothing stored gives every default", async () => {
    useStorage(fakeStorage());
    const settings = await loadSettings();
    assert.deepEqual(settings, defaultSettings);
});

test("what is stored wins over the default", async () => {
    useStorage(fakeStorage({font: false, font_size: 22, font_family: "Georgia"}));
    const settings = await loadSettings();
    assert.equal(settings["font"], false);
    assert.equal(settings["font_size"], 22);
    assert.equal(settings["font_family"], "Georgia");
    assert.equal(settings["mode"], defaultSettings["mode"]);   // untouched
});

test("false is kept, and not mistaken for nothing stored", async () => {
    // The three checkboxes default to true, so storing false has to survive
    useStorage(fakeStorage({spaces: false, mode: false, completion_button: false}));
    const settings = await loadSettings();
    assert.equal(settings["spaces"], false);
    assert.equal(settings["mode"], false);
    assert.equal(settings["completion_button"], false);
});

test("saving leaves the other settings alone", async () => {
    const storage = fakeStorage({font_size: 22});
    useStorage(storage);
    await saveSettings({font_family: "Calibri"});
    assert.equal(storage.stored["font_size"], 22);
    assert.equal(storage.stored["font_family"], "Calibri");
});

test("what is written can be read back", async () => {
    useStorage(fakeStorage());
    await saveSettings({dark_mode: true, built_commands: [{type: "\\newcommand", newInput: "\\RR", output: "\\mathbb{R}"}]});
    const settings = await loadSettings();
    assert.equal(settings["dark_mode"], true);
    assert.equal(settings["built_commands"][0].newInput, "\\RR");
});

test("the stored settings become what convert() expects", () => {
    const settings = {...defaultSettings, mode: false, font: true, spaces: false,
                      formatting: true, built_commands: [1]};
    assert.deepEqual(conversionSettings(settings), {
        mathMode: false,
        mathFont: true,
        adjustSpaces: false,
        adjustFormatting: true,
        customCommands: [1]
    });
});

test("the install reason stays until the message has been read", async () => {
    // A popup can be closed, or reloaded by the phone, before the welcome has been read.
    // Reading the reason used to consume it, so the message was gone either way
    const storage = fakeStorage({reason: "install"});
    useStorage(storage);
    assert.equal(await installReason(), "install");
    assert.equal(await installReason(), "install");
    await forgetInstallReason();
    assert.equal(await installReason(), undefined);
});

test("the first box is kept on the device, and the settings where they were", async () => {
    // Chrome refuses a whole write when one item is over its sync limit, and the first
    // box is the one thing here with no size to it
    const synced = fakeStorage();
    const device = fakeStorage();
    useStorage(synced, device);
    await saveSettings({box1: "$\\alpha$", font_family: "Georgia"});
    assert.equal(device.stored["box1"], "$\\alpha$");
    assert.equal(synced.stored["box1"], undefined);
    assert.equal(synced.stored["font_family"], "Georgia");
    assert.equal(device.stored["font_family"], undefined);
});

test("what an older version left in sync storage is taken across, not lost", async () => {
    // Whoever upgrades should find the first box as they left it
    const synced = fakeStorage({box1: "left in 3.0.0", font_size: 22});
    const device = fakeStorage();
    useStorage(synced, device);
    const settings = await loadSettings();
    assert.equal(settings["box1"], "left in 3.0.0");
    assert.equal(settings["font_size"], 22);
    assert.equal(device.stored["box1"], "left in 3.0.0");
    // And the copy goes once it has been taken across, and only the copy
    assert.equal(synced.stored["box1"], undefined);
    assert.equal(synced.stored["font_size"], 22);
});

test("the copy in sync storage stays until the device has the text", async () => {
    // A write that is still going, or that never ends, is no reason to delete anything
    const synced = fakeStorage({box1: "left in 3.0.0"});
    const device = {...fakeStorage(), set() {}};
    useStorage(synced, device);
    const settings = await loadSettings();
    assert.equal(settings["box1"], "left in 3.0.0");
    assert.equal(synced.stored["box1"], "left in 3.0.0");
});

test("what the device holds wins over the copy left behind", async () => {
    const synced = fakeStorage({box1: "the old copy"});
    const device = fakeStorage({box1: "what was written here"});
    useStorage(synced, device);
    const settings = await loadSettings();
    assert.equal(settings["box1"], "what was written here");
    // Everyone who went through 3.0.1 is in this case, so the copy has to go here too
    assert.equal(synced.stored["box1"], undefined);
    assert.equal(device.stored["box1"], "what was written here");
});

test("where the two storages are the same, the first box is not deleted", async () => {
    // Firefox keeps everything in local storage: there is no copy, only the text itself
    const storage = fakeStorage({box1: "$\\alpha$"});
    useStorage(storage);
    const settings = await loadSettings();
    assert.equal(settings["box1"], "$\\alpha$");
    assert.equal(storage.stored["box1"], "$\\alpha$");
});

test("settings kept on the device by mistake go back to sync storage", async () => {
    // Chrome 148 brought a 'browser' of its own, and MatTalX took it for Firefox
    const command = (newInput, output) => ({type: "\\newcommand", newInput, output});
    const synced = fakeStorage({font_size: 22, built_commands: [command("\\RR", "old"), command("\\QQ", "q")]});
    const device = fakeStorage({font_size: 16, built_commands: [command("\\RR", "new")],
                                box1: "$x$", notes_seen: "3.2.0"});
    useStorage(synced, device);
    const [settings, again] = await Promise.all([loadSettings(), loadSettings()]);
    assert.deepEqual(settings, again);
    // What the user has been seeing wins, and the commands that seemed lost are back
    assert.equal(settings["font_size"], 16);
    assert.deepEqual(settings["built_commands"], [command("\\QQ", "q"), command("\\RR", "new")]);
    assert.deepEqual(synced.stored["built_commands"], settings["built_commands"]);
    // Only the settings leave the device
    assert.deepEqual(device.stored, {box1: "$x$", notes_seen: "3.2.0"});
});

test("the settings from before are found again when nothing was saved since", async () => {
    const synced = fakeStorage({font_size: 22});
    useStorage(synced, fakeStorage({reason: "update"}));
    assert.equal((await loadSettings())["font_size"], 22);
    assert.deepEqual(synced.stored, {font_size: 22});
});

test("a fresh install is remembered, and carries no version to start from", async () => {
    const device = fakeStorage({previous_version: "2.7.4"});
    useStorage(fakeStorage(), device);
    await rememberInstallReason({reason: "install"});
    assert.equal(await installReason(), "install");
    assert.equal(await updatedFrom(), undefined);
});

test("an update is remembered with the version it came from", async () => {
    const device = fakeStorage();
    useStorage(fakeStorage(), device);
    await rememberInstallReason({reason: "update", previousVersion: "3.0.1"});
    assert.equal(await installReason(), "update");
    assert.equal(await updatedFrom(), "3.0.1");
});

test("a fix is an update like any other", async () => {
    // It used to be dropped on the floor: 3.0.0 and 3.0.1 counted as the same release,
    // so a fix had nothing to announce and said nothing
    useStorage(fakeStorage(), fakeStorage());
    await rememberInstallReason({reason: "update", previousVersion: "3.1.0"});
    assert.equal(await installReason(), "update");
    assert.equal(await updatedFrom(), "3.1.0");
});

test("two updates before the popup is opened keep the first version", async () => {
    // Otherwise what came between the two would never be shown to anybody
    useStorage(fakeStorage(), fakeStorage());
    await rememberInstallReason({reason: "update", previousVersion: "3.0.1"});
    await rememberInstallReason({reason: "update", previousVersion: "3.1.0"});
    assert.equal(await updatedFrom(), "3.0.1");
});

test("reading the message forgets why MatTalX was loaded, version and all", async () => {
    useStorage(fakeStorage(), fakeStorage());
    await rememberInstallReason({reason: "update", previousVersion: "3.0.1"});
    await forgetInstallReason();
    assert.equal(await installReason(), undefined);
    assert.equal(await updatedFrom(), undefined);
});

test("the notes that have been read are written down, on the device", async () => {
    const synced = fakeStorage();
    const device = fakeStorage();
    useStorage(synced, device);
    assert.equal(await notesSeen(), undefined);
    await rememberNotesSeen("3.1.0");
    assert.equal(await notesSeen(), "3.1.0");
    // Reading them on a laptop is no reason for a phone never to show them
    assert.equal(synced.stored["notes_seen"], undefined);
    assert.equal(device.stored["notes_seen"], "3.1.0");
});

test("a key press is matched against the shortcut the browser owns", () => {
    const press = (key, held = {}) => ({key: key, altKey: false, ctrlKey: false,
                                        shiftKey: false, metaKey: false, ...held});
    assert.ok(isShortcut(press("c", {altKey: true}), "Alt+C"));
    assert.ok(isShortcut(press("C", {altKey: true}), "Alt+C"));
    // Every other key has to match, or Alt+Shift+C would answer to Alt+C
    assert.ok(!isShortcut(press("c", {altKey: true, shiftKey: true}), "Alt+C"));
    assert.ok(isShortcut(press("c", {altKey: true, shiftKey: true}), "Alt+Shift+C"));
    assert.ok(!isShortcut(press("c", {altKey: true}), "Alt+Shift+C"));
    assert.ok(!isShortcut(press("w", {altKey: true}), "Alt+C"));
    assert.ok(!isShortcut(press("c", {ctrlKey: true}), "Alt+C"));
    assert.ok(isShortcut(press("c", {ctrlKey: true}), "Ctrl+C"));
    // What a Mac says, and what the browser shows when there is nothing to show
    assert.ok(isShortcut(press("c", {metaKey: true}), "Command+C"));
    assert.ok(isShortcut(press("c", {ctrlKey: true}), "MacCtrl+C"));
    assert.ok(!isShortcut(press("c", {altKey: true}), "Not set"));
    assert.ok(!isShortcut(press("c", {altKey: true}), ""));
    assert.ok(!isShortcut(press("c", {altKey: true}), undefined));
});

test("math mode starts off, so prose stays prose", () => {
    // Someone who writes an ordinary sentence and presses the shortcut should get their
    // sentence back, not every letter of it in a mathematical font. The maths is what
    // goes between '$', '\\(' or '\\['
    assert.equal(defaultSettings["mode"], false);
    assert.equal(conversionSettings(defaultSettings).mathMode, false);
});

test("the keys a phone hides follow the touch screen, like the completion button", () => {
    // '$', '\\', '{' and '}' are a few taps deep on a phone keyboard, so MatTalX offers
    // them as buttons wherever it offers the completion button: on a touch screen, and
    // anywhere else the user asks for them
    assert.ok("main_symbols" in defaultSettings);
    assert.equal(defaultSettings["main_symbols"], defaultSettings["completion_button"]);
    // Neither is part of the conversion, so neither reaches core.js
    assert.ok(!("main_symbols" in conversionSettings(defaultSettings)));
});

test("a setting the user changed comes back, and the rest keep their defaults", () => {
    // Nothing stored for main_symbols means the touch screen decides, as on a fresh install
    useStorage(fakeStorage({"main_symbols": true, "mode": true}));
    return loadSettings().then((settings) => {
        assert.equal(settings["main_symbols"], true);
        assert.equal(settings["mode"], true);
        assert.equal(settings["font"], defaultSettings["font"]);
    });
});
