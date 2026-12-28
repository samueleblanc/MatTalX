/*
    Checks the release notes themselves and how much of them a user is shown

    The table is data, so most of this is about keeping it honest: every published version
    needs an entry, and the first test here is the one that fails when a version is bumped
    and its notes are forgotten. That is the whole point of the file: the message used to
    be one block of prose rewritten by hand, and nothing noticed when it wasn't.
*/

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
    notesSeen,
    rememberNotesSeen,
    updatedFrom,
    rememberInstallReason,
    installReason,
    forgetInstallReason,
    useStorage
} from "../common/settings.js";
import {
    releaseNotes,
    notesShown,
    compareVersions,
    notesFor,
    notesSince,
    updateText
} from "../common/release-notes.js";

const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url)));
const chrome = read("../chrome/manifest.json");
const firefox = read("../firefox/manifest.json");
const packaged = read("../package.json");

test("the version being shipped has notes to show", () => {
    assert.ok(notesFor(chrome.version),
              "no entry in release-notes.js for " + chrome.version +
              ": every version says something, a fix included");
});

test("the three places that carry the version agree", () => {
    assert.equal(firefox.version, chrome.version);
    assert.equal(packaged.version, chrome.version);
});

test("the newest release is the one at the top", () => {
    assert.equal(releaseNotes[0].version, chrome.version);
});

test("the table is newest first, with no version twice", () => {
    const seen = new Set();
    for (let i=0; i<releaseNotes.length; i+=1) {
        const release = releaseNotes[i];
        assert.match(release.version, /^\d+\.\d+\.\d+$/, release.version);
        assert.ok(!seen.has(release.version), release.version + " is in the table twice");
        seen.add(release.version);
        assert.ok(Array.isArray(release.notes) && (release.notes.length > 0),
                  release.version + " has no notes");
        if (i > 0) {
            assert.equal(compareVersions(releaseNotes[i-1].version, release.version), 1,
                         release.version + " is out of order");
        };
    };
});

test("a version is read as numbers, not as text", () => {
    assert.equal(compareVersions("3.1.0", "3.0.1"), 1);
    assert.equal(compareVersions("3.0.1", "3.1.0"), -1);
    assert.equal(compareVersions("3.0.1", "3.0.1"), 0);
    // The one that comparing the strings would get wrong
    assert.equal(compareVersions("3.10.0", "3.9.0"), 1);
    // A version written short is the same as one written out
    assert.equal(compareVersions("3.1", "3.1.0"), 0);
});

test("the notes shown are the ones above the mark", () => {
    const since = notesSince("3.0.1");
    assert.deepEqual(since.shown.map((release) => release.version), ["3.2.1", "3.2.0", "3.1.0"]);
    assert.equal(since.hidden, 0);
    // The mark itself is something the user has read
    assert.ok(!notesSince("3.1.0").shown.some((release) => release.version === "3.1.0"));
    // Nothing read yet means the whole table
    assert.equal(notesSince(undefined).shown.length, Math.min(releaseNotes.length, notesShown));
});

test("past the cap the rest are counted rather than written out", () => {
    const since = notesSince(undefined, 2);
    assert.equal(since.shown.length, 2);
    assert.equal(since.hidden, releaseNotes.length - 2);
    const text = updateText(releaseNotes[0].version, undefined, 2);
    assert.match(text, /… and \d+ earlier updates?$/);
});

test("one left over is one update, not one updates", () => {
    const text = updateText(releaseNotes[0].version, undefined, releaseNotes.length - 1);
    assert.match(text, /… and 1 earlier update$/);
});

test("the message says what it is counting from", () => {
    const text = updateText("3.1.0", "3.0.1");
    assert.ok(text.includes("3.1.0"), text);
    assert.ok(text.includes("since 3.0.1"), text);
    // Every note of that release is in there
    for (const note of notesFor("3.1.0").notes) {
        assert.ok(text.includes(note), "missing: " + note.slice(0, 40));
    };
});

test("a release with a headline shows it wherever it appears", () => {
    const withHeadline = releaseNotes.find((release) => release.headline);
    assert.ok(withHeadline, "no release in the table has a headline to test");
    // On its own, which is what the user upgrading onto it saw
    assert.ok(updateText(withHeadline.version, "0.0.0").includes(withHeadline.headline));
    // And underneath a newer release, for the user who skipped it and needs it as much
    if (compareVersions(releaseNotes[0].version, withHeadline.version) > 0) {
        const under = updateText(releaseNotes[0].version, "0.0.0", releaseNotes.length);
        assert.ok(under.includes(withHeadline.headline), under);
        assert.ok(under.includes(withHeadline.notes[0]), under);
    };
});

test("an update always says something, even with nothing above the mark", () => {
    // A user who has read everything and takes a fix still hears about the fix
    const version = releaseNotes[0].version;
    const text = updateText(version, version);
    assert.ok(text.includes(version), text);
    assert.ok(text.includes(notesFor(version).notes[0]), text);
    // And nothing claims to be counting from anywhere
    assert.ok(!text.includes("since"), text);
});

test("a version nobody wrote about still says hello rather than nothing", () => {
    const text = updateText("9.9.9", "9.9.9");
    assert.ok(text.includes("9.9.9"), text);
    assert.ok(text.length > 0);
});

test("a downgrade is not an announcement of what the user already has", () => {
    // Going back to 3.0.1 from 3.1.0 should not read as news from 3.1.0
    const text = updateText("3.0.1", "3.1.0");
    assert.ok(!text.includes("since 3.1.0"), text);
    assert.ok(text.includes("3.0.1"), text);
    // A release above the version in hand is left out whatever the mark says
    assert.ok(!notesSince("2.7.5", notesShown, "3.0.1").shown
                 .some((release) => release.version === "3.1.0"));
});

test("nothing in the notes carries a mark the conversion uses", () => {
    // They are written in the second box, next to converted text, so a stray private-use
    // character or a spacing mark would be shown to the user as it is
    for (const release of releaseNotes) {
        const text = [release.headline || ""].concat(release.notes).join("");
        assert.ok(!/[✐✎]/.test(text), release.version);
    };
});

/* The whole path, as the popup walks it: what the browser said, what the device holds,
   and the text that comes out of the two. Only the two boxes are missing. */

function fakeStorage(content = {}) {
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

async function whatThePopupWouldShow(version) {
    // The three lines popup-specific.js runs, with the manifest's version handed in
    if (await installReason() === "install") {
        return "the tutorial";
    };
    const [seen, from] = await Promise.all([notesSeen(), updatedFrom()]);
    return updateText(version, seen || from);
};

test("upgrading from a version that never wrote a mark counts from where it came", async () => {
    useStorage(fakeStorage(), fakeStorage());
    await rememberInstallReason({reason: "update", previousVersion: "3.0.1"});
    assert.match(await whatThePopupWouldShow("3.1.0"), /since 3\.0\.1/);
});

test("the mark the user left wins over the version the update came from", async () => {
    useStorage(fakeStorage(), fakeStorage({notes_seen: "3.0.0"}));
    await rememberInstallReason({reason: "update", previousVersion: "3.0.1"});
    const text = await whatThePopupWouldShow("3.1.0");
    assert.match(text, /since 3\.0\.0/);
    assert.ok(text.includes("3.0.1"), "the release in between is announced too");
});

test("reading the message is the end of it, and the next update starts from there", async () => {
    const device = fakeStorage();
    useStorage(fakeStorage(), device);
    await rememberInstallReason({reason: "update", previousVersion: "3.0.1"});
    assert.match(await whatThePopupWouldShow("3.1.0"), /since 3\.0\.1/);
    // What messageRead() does once the message has been used
    await forgetInstallReason();
    await rememberNotesSeen("3.1.0");
    assert.equal(await installReason(), undefined);
    // A fix on top of that still says something, and nothing older comes back with it
    await rememberInstallReason({reason: "update", previousVersion: "3.1.0"});
    const after = await whatThePopupWouldShow("3.1.0");
    assert.ok(!after.includes("3.0.1"), after);
    assert.ok(after.includes("3.1.0"), after);
});

test("a fresh install reads the tutorial rather than the back catalogue", async () => {
    useStorage(fakeStorage(), fakeStorage());
    await rememberInstallReason({reason: "install"});
    assert.equal(await whatThePopupWouldShow("3.1.0"), "the tutorial");
});
