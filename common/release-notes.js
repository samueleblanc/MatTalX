/*
    What each version of MatTalX brought, and which of it the user has not read yet.

    Knows nothing about the DOM or the browser: the popup asks for the text and writes it
    in its second box, and the tests ask the same questions of the same functions.

    Every published version needs an entry here, a fix included. A test fails when the
    version in the manifest has none, which is what keeps this file from going stale: the
    message used to be one block of text rewritten by hand, so a version that nobody
    remembered to write about announced the one before it instead.
*/

"use strict";

// The two names as they write themselves, out here so that a note can use one
// without spelling it out again
const name = "𝑀ᴀᴛ𝑇ᴀʟ𝑋";
const latex = "𝐿ᴬ𝑇ᴇ𝑋";

// Newest first, so a release is added at the top. 'headline' is for a release with
// something to say beyond a list of changes, and is shown above that release's list
// wherever it appears: a user who skipped it needs it as much as one who did not
export const releaseNotes = [
    {
        version : "3.2.1",
        notes : [
            "Bug fix: On recent versions of Chrome and Edge, your settings follow you between devices " +
            "again, and the commands you built before 3.0.0 are back if they had gone missing."
        ]
    },
    {
        version : "3.2.0",
        notes : [
            "Your own commands can now take arguments! For instance, with '\\newcommand{\\norm}[1]{\\|#1\\|}' in " +
            "Settings, '\\norm{x}' gives ‖𝑥‖.",
            "Bug fix: Inline conversion works more smoothly in more websites than it used to."
        ]
    },
    {
        version : "3.1.0",
        notes : [
            "Added new commands " + latex + " has that " + name + " did not: '\\bigcup', " +
            "'\\exp', '\\leqq', '\\triangle', '\\checkmark', and many more!",
            "'\\frac{a+b}{c}' gives (a+b)/c. It used to give (a+b/c), a different number.",
            "A new setting, 'Adjust formatting'. If on, it will adjust line breaks like in " + latex + ".",
            "Every capital Greek letter has a '\\var' twin, always in the maths font.",
            "You don't need to put curly brackets when adding accents: \\'e now gives é."
        ]
    },
    {
        version : "3.0.1",
        notes : [
            "In a page, only the maths is rewritten. The prose around it keeps its formatting.",
            "Bug fix: The cursor stays where you left it.",
            "Bug fix: Firefox for Android shows its welcome message."
        ]
    },
    {
        version : "3.0.0",
        headline : name + " now works where you write, without opening this popup:\r\n" +
        "  Alt+Shift+W  converts what you have written, in the page\r\n" +
        "  Alt+Shift+C  suggests a command as you write it, here or in the page\r\n" +
        "  Alt+Shift+M  opens and closes " + name + "\r\n\r\n" +
        "The shortcuts moved to Alt+Shift, out of the way of other sites. Yours are " +
        "listed under Settings, where you can also change them.\r\n\r\n" +
        "If the two new ones say 'Not set' there, that is your browser rather than " + name +
        ": Settings has a button that opens the page where you can set them.",
        notes : [
            "Math mode starts off, so an ordinary sentence stays one. The maths goes between " +
            "$ ... $, \\( ... \\) or \\[ ... \\].",
            "A suggestion shows what the command gives: '\\implies: ⟹'.",
            "A command takes what follows it, curly brackets or not: '\\mathbf x' and " +
            "'\\mathbf {x}' both give \u{1D499}.",
            "Converting a text a second time no longer breaks it.",
            "When nothing happens, " + name + " says why.",
            "Converting is about ten times faster."
        ]
    }
];

// How many releases are written out before the rest are only counted. Someone who writes
// with the shortcuts alone can go a long time without opening this popup, and the box
// should still be something to read rather than a history of the extension
export const notesShown = 4;

export function compareVersions(one, other) {
    // -1, 0 or 1, reading "3.1.0" as the three numbers it is rather than as a string:
    // "3.10.0" is above "3.9.0", which is not what comparing the text would say
    const parts = (version) => String(version).split(".").map((piece) => parseInt(piece, 10) || 0);
    const left = parts(one);
    const right = parts(other);
    for (let i=0; i<Math.max(left.length, right.length); i+=1) {
        const a = (left[i] === undefined) ? 0 : left[i];
        const b = (right[i] === undefined) ? 0 : right[i];
        if (a !== b) {
            return (a < b) ? -1 : 1;
        };
    };
    return 0;
};

export function notesFor(version) {
    // The one release's entry, or nothing when it has none
    return releaseNotes.find((release) => compareVersions(release.version, version) === 0);
};

export function notesSince(mark, limit=notesShown, upTo) {
    // Every release above the mark, newest first, and how many of them are not written out
    // A mark nobody has is read as "everything", which is what a fresh table should say
    // 'upTo' leaves out a release newer than the version in hand, which is news to nobody.
    // The table ships with the extension, so that only happens on a downgrade
    const newer = releaseNotes.filter((release) =>
        ((!mark) || (compareVersions(release.version, mark) > 0)) &&
        ((!upTo) || (compareVersions(release.version, upTo) <= 0)));
    return {shown: newer.slice(0, limit), hidden: Math.max(newer.length - limit, 0)};
};

function writeRelease(release) {
    const lines = [release.version];
    if (release.headline) {
        lines.push("", release.headline, "");
    };
    for (const note of release.notes) {
        lines.push("  • " + note);
    };
    return lines.join("\r\n");
};

export function updateText(version, mark, limit=notesShown) {
    // What the second box says after an update: every release the user has not read yet
    // An update always says something. When the mark is already the version in hand, or
    // there is nothing above it, what is announced is the version itself, so that a fix
    // is not a silent one
    let {shown, hidden} = notesSince(mark, limit, version);
    let since = mark;
    if (shown.length === 0) {
        const own = notesFor(version);
        shown = (own) ? [own] : [];
        hidden = 0;
        since = null;
    };
    const header = ((since) && (compareVersions(version, since) > 0)) ?
        name + " " + version + " — what has changed since " + since :
        "Welcome to " + name + " " + version;
    if (shown.length === 0) {
        return header;   // A version nobody wrote about still says hello
    };
    const blocks = shown.map(writeRelease);
    if (hidden > 0) {
        blocks.push("… and " + hidden + " earlier update" + ((hidden === 1) ? "" : "s"));
    };
    return header + "\r\n\r\n" + blocks.join("\r\n\r\n");
};
