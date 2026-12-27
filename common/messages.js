/*
    Messages for first time user or after an update
    This file will be pasted in popup.js
*/

// What each shortcut does, in the order the message lists them. The one that opens MatTalX
// has a different name in each browser, so it is the one that is neither of the others
const shortcutUses = [
    {
        is : (name) => name === "convert_inline",
        use : "converts what you have written",
        suggested : "Alt+Shift+W"
    },
    {
        is : (name) => name === "complete_inline",
        use : "suggests a command as you write it",
        suggested : "Alt+Shift+C"
    },
    {
        is : (name) => (name !== "convert_inline") && (name !== "complete_inline"),
        use : "opens and closes 𝑀ᴀᴛ𝑇ᴀʟ𝑋",
        suggested : "Alt+Shift+M"
    }
];

function shortcutsMessage(commands) {
    // The part of the welcome message about the shortcuts, and whether one is missing
    // 'commands' is what the browser answered, or null when it did not: the suggested keys
    // are then the best guess there is
    const shortcuts = shortcutUses.map(({is, use, suggested}) => {
        const command = (commands) ? commands.find((one) => is(one.name)) : undefined;
        return {use, suggested, keys: (command) ? command.shortcut : suggested};
    });
    const assigned = shortcuts.filter((one) => one.keys);
    const missing = shortcuts.filter((one) => !one.keys);
    const list = (some, keys) => some.map((one) => "  " + one[keys] + "  " + one.use + "\r\n").join("");

    // Without one of the two that work in a page, the popup is still needed for now
    const worksInPage = (shortcuts[0].keys) || (shortcuts[1].keys);
    let text = (worksInPage) ?
        "You do not need this popup. Wherever you write on the web:\r\n" + list(assigned, "keys") + "\r\n" :
        "𝑀ᴀᴛ𝑇ᴀʟ𝑋 also works wherever you write on the web, once its shortcuts are assigned.\r\n\r\n";
    if (missing.length > 0) {
        const which = (assigned.length === 0) ? "any of the shortcuts" :
            (missing.length === 1) ? "this shortcut" : "these shortcuts";
        text += "Your browser did not assign " + which + ". Press '" + assignShortcutsBtn.value +
        "' below to do it. We suggest:\r\n" + list(missing, "suggested") + "\r\n";
    };
    if ((!worksInPage) && (assigned.length > 0)) {
        text += "Already assigned:\r\n" + list(assigned, "keys") + "\r\n";
    };
    // The keys that suggest a command, which the message mentions once more further down
    return {text, anyMissing: missing.length > 0, completeKeys: shortcuts[1].keys};
};

function phoneMessage() {
    // The same part for Firefox for Android, where there are no shortcuts: the popup is the
    // only way to convert, so the message says how to use it instead
    return "Write in the box above, tap Convert, then tap Copy text and paste the result " +
    "wherever you want.\r\n\r\n";
};

function completionTip(completeKeys) {
    // How to find a command one cannot remember
    // Without shortcuts there is only the button, which can be hidden: there is then no tip
    if ((!browserCommands) && (!showCompletionBtn.checked)) {
        return "";
    };
    const how = (!browserCommands) ? "tap Completion" :
        "press " + ((completeKeys) ? completeKeys : "the shortcut that suggests commands");
    return " If you cannot remember one, write a part of it and " + how + ": '\\arrow' finds '\\rightarrow'.";
};

// Message for first time users
function firstMessage(version, commands) {
    // Fills both boxes: something to convert on the left, what to do with it on the right.
    // The first thing someone does should be pressing Convert and seeing it work, rather
    // than reading a list of what can go wrong.
    const example = "For all $\\epsilon > 0$, there is $N > 0$ such that $n > N$ implies $|x_n - x| < \\epsilon$, where $x \\in \\mathbb R$.";
    // Without the commands API, which is Firefox for Android, nothing is said of shortcuts
    const shortcuts = (browserCommands) ? shortcutsMessage(commands) :
        {text: phoneMessage(), anyMissing: false, completeKeys: ""};
    const tutorial = "Welcome to 𝑀ᴀᴛ𝑇ᴀʟ𝑋 " + version + "! " + ((browserCommands) ? "Press" : "Tap") + " Convert to see what the box above gives.\r\n\r\n" +
    shortcuts.text +
    "The maths goes between $ ... $, so an ordinary sentence stays an ordinary sentence. " +
    "To convert everything without writing the dollar signs, tick 'Math mode' under the question mark (?).\r\n\r\n" +
    "Commands are the ones from 𝐿ᴬ𝑇ᴇ𝑋, and they all start with a backslash." +
    completionTip(shortcuts.completeKeys) + "\r\n\r\n" +
    "Everything has to fit on a line, so x^{x^{x}} has no answer. When a command has none, " +
    "𝑀ᴀᴛ𝑇ᴀʟ𝑋 names it under the second box.";
    textIn.value = example;  // In "text_input" form
    textOut.value = tutorial;  // In "text_input" form
    textOut.disabled = false;  // Or the message is the one thing that cannot be copied
    assignShortcutsBtn.style.display = (shortcuts.anyMissing) ? "inline-block" : "none";
};

// Message after an update
function updateMessage(version, since) {
    // Writes in the second box every release the user has not read about yet, newest first
    // What each version brought is in release-notes.js, which popup.js imports, so there
    // is nothing here to change by hand any more
    textOut.value = updateText(version, since);
    textOut.disabled = false;  // Or the message is the one thing that cannot be copied
};
