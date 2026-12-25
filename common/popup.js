/*
    The interface of MatTalX: the popup where the user writes LaTeX commands and reads
    the converted text, which can then be copied and sent via Messenger, Instagram, X, etc.

    The conversion itself lives in core.js, which knows nothing about the DOM.
*/


/*
    CODE STRUCTURE
    
    N.B. Every section header has the format: /// NAME /// and every subsection: * Name *


    /// GLOBALS ///  -> All the global variables
    │
    ├─ HTMLElements
    │   └─ Settings
    ├─ Other
    │
    /// FUNCTIONS ///  -> All the functions
    │
    ├─ Front-end
    ├─ Build commands and operators
    ├─ Completion box
    └─ Main
*/


/**************************************************************************************/

"use strict";

import {
    convert,
    errorHeader,
    resetErrors,
    reportError
} from "./core.js";

import {
    findWord,
    semiAutoCompletion,
    completionList
} from "./completion.js";

import {
    defaultSettings,
    loadSettings,
    saveSettings,
    conversionSettings,
    installReason,
    updatedFrom,
    notesSeen,
    rememberNotesSeen,
    forgetInstallReason,
    isShortcut
} from "./settings.js";

import { updateText } from "./release-notes.js";

/// GLOBALS ///




//-----------------------------------------------------//


/** HTMLElements **/

// Convert button
const convertButton = document.getElementById("convert");
convertButton.onclick = function() {main()};

// Opens the page where the browser lets the user set the shortcuts
// Originally hidden, shown by the welcome message when a shortcut is missing
const assignShortcutsBtn = document.getElementById("assignShortcuts");
assignShortcutsBtn.onclick = function() {
    // Opening that page closes the popup. The message has the keys to set, so it is still
    // there when the user comes back, and says which shortcuts are left by then
    keepWelcome = true;
    openShortcutSettings();
};

// Copy button
const copyButton = document.getElementById("copy");
copyButton.onclick = function() {copyTextOut()};

// Clear button
const resetButton = document.getElementById("reset");
resetButton.onclick = function() {clear()};

// Button to open the completion popup
const completionBtn = document.getElementById("completionBtn");
completionBtn.onclick = function() {getCompletion()};

// '$', '\\', '{' and '}': the four a phone keyboard buries a few taps deep
// Hidden like the completion button, and shown by the same kind of setting
const symbolRow = document.getElementById("symbolRow");
const symbolButtons = [...document.getElementsByClassName("symbolBtn")];
for (const button of symbolButtons) {
    button.onclick = function() {writeSymbol(button.value)};
};

// Originally hidden
// Can be accessed with a keyboard shortcut (Alt+Shift+C by default) or by clicking the button
const completionPopup = document.getElementById("completion");

// Adjust spaces button
const spacesButton = document.getElementById("adjust");
const formattingButton = document.getElementById("formatting");

// Mathematical font button
const changeFontButton = document.getElementById("mathFont");

// Math mode button
const changeModeButton = document.getElementById("mathMode");

// Settings popup
const settingsBtn = document.getElementById("settingsBtn");
settingsBtn.onclick = function() {openSettings()};
const settingsBox = document.getElementById("settingsBox");
const resetSettingsButton = document.getElementById("resetSettingsBtn");
resetSettingsButton.onclick = function() {resetSettings()};

// First and second text box
const textIn = document.getElementById("text_in");
const textOut = document.getElementById("text_out");

const mistakesBox = document.getElementById("mistakes");


// Settings

// Style
const darkMode = document.getElementById("darkMode");
const fontSize = document.getElementById("fontSize");
const fontFamily = document.getElementById("fontFamily");

// Keyboard shortcuts

// Shortcuts settings
const setCopyInputKey = document.getElementById("shortCopyInputK");
const setCopyInputLetter = document.getElementById("shortCopyInputL");
const setCopyOutputKey = document.getElementById("shortCopyOutputK");
const setCopyOutputLetter = document.getElementById("shortCopyOutputL");
const showCompletionBtn = document.getElementById("showCompletionBtn");
const showMainSymbols = document.getElementById("showMainSymbols");

// The shortcut that opens MatTalX belongs to the browser, not to MatTalX, so the Settings box
// can only show it and open the page where the browser lets the user change it
const settingsOpenShortcut = document.getElementById("settingsOpenShortcut");
const settingsInlineShortcut = document.getElementById("settingsInlineShortcut");
const settingsCompleteShortcut = document.getElementById("settingsCompleteShortcut");
const shortcutNote = document.getElementById("shortcutNote");
const browserShortcuts = document.getElementById("browserShortcuts");
const changeShortcutBtn = document.getElementById("changeShortcutBtn");
changeShortcutBtn.onclick = function() {openShortcutSettings()};

// Commands & Operators
const buildCommandsBtn = document.getElementById("buildNewCommand");
buildCommandsBtn.onclick = function() {buildNewCommand()};
const commandsBuilt = document.getElementById("commandsBuilt");


// Keeping what the user does, as they do it

// The first box and the four switches of the question mark menu
textIn.addEventListener("input", () => {
    messageRead();
    saveSoon();
});
for (const button of [spacesButton, formattingButton, changeFontButton, changeModeButton]) {
    button.addEventListener("change", () => {
        messageRead();
        saveSoon();
    });
};

// The Settings box. Nothing here waits for the box to be closed any more
darkMode.addEventListener("change", saveSoon);
fontSize.addEventListener("input", settingChanged);
fontFamily.addEventListener("change", settingChanged);
setCopyInputKey.addEventListener("change", settingChanged);
setCopyOutputKey.addEventListener("change", settingChanged);
setCopyInputLetter.addEventListener("input", settingChanged);
setCopyOutputLetter.addEventListener("input", settingChanged);
showCompletionBtn.addEventListener("change", settingChanged);
showMainSymbols.addEventListener("change", settingChanged);

// The table builds its rows as they are asked for, so it is the table that listens
commandsBuilt.addEventListener("input", saveSoon);
commandsBuilt.addEventListener("change", saveSoon);

//-----------------------------------------------------//


/** Other **/

// The suggestions currently shown, and which one the arrows are on
let suggestions = [];
let chosenSuggestion = 0;

// True once the stored settings have reached the interface. Nothing is saved before that:
// what the boxes hold until then is the plain HTML the popup was built from, and writing
// that back is how every setting, and every command the user built, gets wiped
let settingsInPlace = false;

// True while the welcome or the update message is in the second box and nothing has been
// done with it. The message is not stored anywhere: it is put back on every load until it
// has been read, so a popup the phone reloads or closes early does not swallow it
let welcomeStanding = false;
// The version the standing message is about, which is what is written down as read once
// it has been. popup-specific.js sets both, since the manifest is the browser's to give
let welcomeVersion = null;
// True once the user left for the browser's shortcut page: closing the popup that way does
// not count as having read the message
let keepWelcome = false;

// True once the popup has actually been on screen. A document that is built and taken
// away again without ever being shown has shown nobody the welcome message, so it is not
// the one that should put it away
let popupWasSeen = (document.visibilityState === "visible");
document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
        popupWasSeen = true;
    };
});

// Saving waits for the typing to stop. Chrome takes 120 writes a minute to sync storage,
// which a key press each would go through in seconds
let saveTimer = null;
const savingWaits = 400;   // ms





// Colors

// Index 0 is for light mode and 1 is for dark mode
const mainColors = {
    "body" : ["white", "#14181a"],
    "text" : {
        "color" : ["black", "whitesmoke"],
        "background" : ["whitesmoke", "rgb(43,43,43)"],
        "border" : ["rgb(231,231,231)", "rgb(47,47,47)"]
    },
    "infoBtn" : ["white", "#14181a"],
    "shortcuts" : ["black", "whitesmoke"],
    "dropdown" : ["whitesmoke", "black"],
    "btnDropdown" : {
        "color" : ["black", "whitesmoke"],
        "background" : ["whitesmoke", "black"],
        "hover" : ["lightgrey", "rgb(41,41,41)"]
    },
    "mainBtn" : {
        "color" : ["black", "whitesmoke"],
        "background" : ["rgb(230,229,229)", "rgb(41,41,41)"],
        "hover" : ["lightgrey", "rgb(53,53,53)"]
    },
    // The suggestion the arrows are sitting on. It used to be read from mainBtn.hover,
    // which is now a darker colour than the highlight the web version draws
    "suggestionChosen" : ["lightgrey", "rgb(61,61,61)"],
    "mistakes" : ["black", "whitesmoke"],
    "completion" : {
        "border" : ["rgb(238,238,238)", "rgb(31,31,31)"],
        "backgroundTrTd" : ["white", "rgb(39,39,39)"]
    },
    "settingsBox" : {
        "background" : ["rgba(245,245,245,0.7)", "rgba(31,31,31,0.7)"],
        "backgroundBackup" : ["whitesmoke", "rgb(31,31,31)"]
    },
    "settingsContent" : {
        "color" : ["black", "whitesmoke"],
        "background" : ["whitesmoke", "rgb(31,31,31)"],
        "input" : {
            "color" : ["black", "whitesmoke"],
            "background" : ["white", "rgb(43,42,42)"]
        },
        "inputBtn" : {
            "color" : ["black", "whitesmoke"],
            "background" : ["rgb(230,229,229)", "rgb(41,41,41)"],
            "hover" : ["lightgrey", "rgb(53,53,53)"]
        }
    }
};


/**************************************************************************************/


/// FUNCTIONS ///

/** Front-end **/

function copyTextOut() {
    // Copy second box (output) to clipboard
    if (textOut.disabled === false) {
        navigator.clipboard.writeText(textOut.value);
        copyButton.value = "Copied!";
        setTimeout(() => {
            copyButton.value = "Copy text";
        }, 2500)  // Returns to initial copyButton
    };
};

function copyTextIn() {
    // Copy first box (input) to clipboard
    navigator.clipboard.writeText(textIn.value);
};

function clear() {
    // Clears everything
    messageRead();
    // The form empties the two boxes itself, and quietly: no input event comes of it, so
    // the empty box is kept from here. Saving waits long enough to see it emptied first
    saveSoon();
    copyButton.value = "Copy text";
    mistakesBox.textContent = "";
    textOut.disabled = true;
    completionPopup.style.display = "none";
    completionPopup.textContent = "";
};

function settingsFromBox() {
    // Everything the interface holds, in the shape settings.js stores
    return {
        "box1" : textIn.value,
        "spaces" : spacesButton.checked,
        "formatting" : formattingButton.checked,
        "font" : changeFontButton.checked,
        "mode" : changeModeButton.checked,
        "dark_mode" : darkMode.checked,
        "font_size" : fontSize.value,
        "font_family" : fontFamily.value,
        "copy_input_key" : setCopyInputKey.value,
        "copy_input_letter" : setCopyInputLetter.value,
        "copy_output_key" : setCopyOutputKey.value,
        "copy_output_letter" : setCopyOutputLetter.value,
        "completion_button" : showCompletionBtn.checked,
        "main_symbols" : showMainSymbols.checked,
        "built_commands" : storeCommands()
    };
};

function saveSoon() {
    // Everything is kept as it is changed rather than as MatTalX closes. A popup on a
    // phone is a page, and a page can be taken away without giving anything time to
    // write: what was hanging off the way out was simply lost
    if (saveTimer !== null) {
        clearTimeout(saveTimer);
    };
    saveTimer = setTimeout(saveNow, savingWaits);
};

function saveNow() {
    // Says so in the mistakes box when the browser refuses, rather than letting the
    // settings quietly stop being kept
    if (saveTimer !== null) {
        clearTimeout(saveTimer);
        saveTimer = null;
    };
    if (!settingsInPlace) {
        return Promise.resolve();
    };
    const settings = settingsFromBox();
    if (welcomeStanding) {
        // The example in the first box came with the message rather than from the user,
        // and comes back with it next time, so it is not what they left there
        delete settings["box1"];
    };
    return saveSettings(settings).then((refused) => {
        if (refused) {
            resetErrors();
            showErrors(reportError("Settings", "not saved, " + refused));
        };
    });
};

function messageRead() {
    // The welcome and the update message stay until they have been used: converted,
    // cleared, typed over or put away by closing MatTalX
    if (!welcomeStanding) {
        return;
    };
    welcomeStanding = false;
    assignShortcutsBtn.style.display = "none";   // It came with the message, and goes with it
    forgetInstallReason();
    if (welcomeVersion) {
        // Where the next message starts from, so nothing is shown twice and nothing is
        // skipped either, however many versions go by before this popup is opened again
        rememberNotesSeen(welcomeVersion);
    };
};

function settingChanged() {
    // A setting is checked, applied and kept the moment it changes. It used to be all
    // three at once when the Settings box was closed, and on a phone that box is more
    // often left than closed
    if (fontSize.value === "") {
        return;   // Half way through typing a number
    };
    resetErrors();
    showErrors("");
    verifySettings(fontSize.value, "font");
    verifySettings(setCopyInputLetter.value, "letter");
    verifySettings(setCopyOutputLetter.value, "letter");
    applySettings();
    saveSoon();
};

function applyTextAndToggles(settings) {
    // The first box and the four checkboxes of the dropdown
    // The example belongs to the welcome message, which is not stored: while it is still
    // standing, applying the settings again would empty the box from under it
    if (!welcomeStanding) {
        textIn.value = settings["box1"];
    };
    spacesButton.checked = settings["spaces"];
    formattingButton.checked = settings["formatting"];
    changeFontButton.checked = settings["font"];
    changeModeButton.checked = settings["mode"];
};

function applySettingsBox(settings) {
    // Everything inside the Settings box
    darkMode.checked = settings["dark_mode"];
    updateMainColors();

    fontSize.value = settings["font_size"];
    textIn.style.fontSize = fontSize.value.toString() + "px";
    textOut.style.fontSize = (parseInt(fontSize.value)+1).toString() + "px";

    fontFamily.value = settings["font_family"];
    textIn.style.fontFamily = fontFamily.value;
    textOut.style.fontFamily = fontFamily.value;

    setCopyInputKey.value = settings["copy_input_key"];
    setCopyInputLetter.value = settings["copy_input_letter"];
    setCopyOutputKey.value = settings["copy_output_key"];
    setCopyOutputLetter.value = settings["copy_output_letter"];

    showCompletionBtn.checked = settings["completion_button"];
    completionBtn.style.display = (showCompletionBtn.checked) ? "inline-block" : "none";
    showMainSymbols.checked = settings["main_symbols"];
    showSymbols();

    buildStoredCommands(settings["built_commands"]);
};

function buildStoredCommands(builtCommands) {
    // Adds a row in the Settings box for each command the user built
    for (let i=commandsBuilt.tBodies.length; i<builtCommands.length; i+=1) {
        buildNewCommand(builtCommands[i]);
    };
};

function showBrowserShortcut(name, shortcut) {
    // Shows a shortcut the browser owns, in the Settings box
    const text = (shortcut) ? shortcut : "Not set";
    if (name === "convert_inline") {
        settingsInlineShortcut.textContent = text;
    } else if (name === "complete_inline") {
        settingsCompleteShortcut.textContent = text;
    } else {
        settingsOpenShortcut.textContent = text;
    };
    noteUnsetShortcuts();
};

function hideBrowserShortcuts() {
    // Firefox for Android has no commands API. There are no browser shortcuts to show
    // there, no page to send anyone to, and no keyboard to press them with anyway
    browserShortcuts.style.display = "none";
};

function noteUnsetShortcuts() {
    // A browser gives a command its shortcut when the extension is installed, and leaves
    // what it has alone afterwards. A command that arrives in an update therefore starts
    // with nothing, and the user has no way of knowing that except by trying it
    const unset = [settingsOpenShortcut, settingsInlineShortcut, settingsCompleteShortcut]
        .filter((shown) => shown.textContent === "Not set").length;
    shortcutNote.textContent = (unset === 0) ? "" :
        ((unset === 1) ? "One of these has no shortcut. " : unset + " of these have no shortcut. ") +
        "Click the button above to set the shortcut" + ((unset === 1) ? "." : "s.");
};

function showErrors(errors) {
    // Writes the errors found by core.js in the box under the output
    mistakesBox.textContent = (errors.length > 0) ? errorHeader + errors : "";
};

function verifySettings(variable, varType) {
    // Makes sure the settings are appropriate
    const restriction = {
        "font" : {
            // Should be fine since 2 char limits in HTML
            min: 1,
            max: 99,
        },
        "letter" : {
            min: "A",
            max: "z",
        }
    };
    if ((variable < restriction[varType].min) || (variable > restriction[varType].max)) {
        const errReason = (varType === "letter") ? "not an accepted character" : "out of range";
        resetErrors();
        showErrors(reportError("Settings", variable + " is " + errReason));
    };
};

function applySettings() {
    // Checks the shortcuts chosen in the Settings box and updates the font
    // Called when MatTalX opens, when the Settings box closes and by resetSettings()

    // Verify if each shortcut is unique
    // A shortcut the browser has not bound reads as "Not set", and one it has not
    // answered about yet reads as nothing at all. Neither is a shortcut, so neither can
    // clash with another one: without this, three blanks counted as three the same
    const listShortcuts = [
        settingsOpenShortcut.textContent,
        settingsInlineShortcut.textContent,
        settingsCompleteShortcut.textContent,
        [setCopyInputKey.value, "+", setCopyInputLetter.value.toUpperCase()].join(""),
        [setCopyOutputKey.value, "+", setCopyOutputLetter.value.toUpperCase()].join("")
    ].filter((shortcut) => (shortcut) && (shortcut !== "Not set"));
    if ((new Set(listShortcuts)).size !== listShortcuts.length) {
        showErrors(reportError("Settings", "At least two shortcuts are identical"));
    };

    textIn.style.fontSize = fontSize.value.toString() + "px";
    textOut.style.fontSize = (parseInt(fontSize.value)+1).toString() + "px";

    textIn.style.fontFamily = fontFamily.value;
    textOut.style.fontFamily = fontFamily.value;

    completionBtn.style.display = (showCompletionBtn.checked) ? "inline-block" : "none";
    showSymbols();
};

function showSymbols() {
    // The four symbol keys follow their setting, the way the completion button does.
    // A class rather than a display, so the stylesheet decides whether they sit on the
    // line with Convert or on one of their own, which is what a phone wants
    symbolRow.classList.toggle("shown", showMainSymbols.checked);
};

function writeSymbol(symbol) {
    // Writes the symbol where the cursor is, or over what is selected, and leaves the
    // cursor after it. Clicking the button takes the focus off the box, but a textarea
    // keeps where its cursor was, so it can be put back exactly
    const start = textIn.selectionStart;
    const end = textIn.selectionEnd;
    textIn.value = textIn.value.substring(0, start) + symbol + textIn.value.substring(end);
    textIn.focus();
    textIn.setSelectionRange(start + symbol.length, start + symbol.length);
};

function resetSettings() {
    // Give each setting its default value
    // Called when the 'Reset' button in the Settings box is clicked
    darkMode.checked = defaultSettings["dark_mode"];
    fontSize.value = defaultSettings["font_size"];
    fontFamily.value = defaultSettings["font_family"];
    setCopyInputKey.value = defaultSettings["copy_input_key"];
    setCopyInputLetter.value = defaultSettings["copy_input_letter"];
    setCopyOutputKey.value = defaultSettings["copy_output_key"];
    setCopyOutputLetter.value = defaultSettings["copy_output_letter"];
    showCompletionBtn.checked = defaultSettings["completion_button"];
    showMainSymbols.checked = defaultSettings["main_symbols"];

    updateMainColors();
    applySettings();
    saveSoon();
};

function updateMainColors() {
    // Updates the colors (light or dark mode) of the popup
    const titleLight = document.getElementById("title_light");
    const titleDark = document.getElementById("title_dark");
    const infoBtnLight = document.getElementById("infoButton_light");
    const infoBtnDark = document.getElementById("infoButton_dark");
    const infoImgLight = document.getElementById("info_light");
    const infoImgDark = document.getElementById("info_dark");
    const dropdownInfo = document.getElementById("dropdownInfo");
    const docsBtn = document.getElementById("docs");
    const gitBtn = document.getElementById("git");
    const adjustSpacesBtn = document.getElementById("adjustSpaces");
    const adjustFormattingBtn = document.getElementById("adjustFormatting");
    const changeFontBtn = document.getElementById("changeFont");
    const changeModeBtn = document.getElementById("changeMode");
    const settingsContent = document.getElementById("settingsContent");
    const settingsContentInp = settingsContent.getElementsByTagName("input");
    const settingsContentSel = settingsContent.getElementsByTagName("select");

    const i = (darkMode.checked) ? 1 : 0;
    document.body.style.backgroundColor = mainColors["body"][i];
    textIn.style.color = mainColors["text"]["color"][i];
    textIn.style.backgroundColor = mainColors["text"]["background"][i];
    textIn.style.border = "2px solid " + mainColors["text"]["border"][i];
    textOut.style.color = mainColors["text"]["color"][i];
    textOut.style.backgroundColor = mainColors["text"]["background"][i];
    textOut.style.border = "2px solid " + mainColors["text"]["border"][i];
    dropdownInfo.style.backgroundColor = mainColors["dropdown"][i];

    // The accent green has a lighter version for a dark background. A colour behind
    // ::selection can't be written on an element, so it goes on a class instead
    document.body.classList.toggle("darkChosen", darkMode.checked);
    document.body.classList.toggle("lightChosen", !darkMode.checked);

    // The pictures in the question mark menu are drawn in black for a light background
    // and in whitesmoke for a dark one, the same way the logo and the question mark are
    const menuPictures = {"docs": "documentation", "git": "github", "settingsBtn": "setting"};
    for (const id of Object.keys(menuPictures)) {
        const name = menuPictures[id] + ((darkMode.checked) ? "_dark" : "") + ".png";
        document.getElementById(id).style.backgroundImage = 'url("images/' + name + '")';
    };

    docsBtn.style.color = mainColors["btnDropdown"]["color"][i];
    docsBtn.style.backgroundColor = mainColors["btnDropdown"]["background"][i];
    docsBtn.addEventListener("mouseenter", (e) => {
        docsBtn.style.backgroundColor = mainColors["btnDropdown"]["hover"][i];
    });
    docsBtn.addEventListener("mouseleave", (e) => {
        docsBtn.style.backgroundColor = mainColors["btnDropdown"]["background"][i];
    });
    gitBtn.style.color = mainColors["btnDropdown"]["color"][i];
    gitBtn.style.backgroundColor = mainColors["btnDropdown"]["background"][i];
    gitBtn.addEventListener("mouseenter", (e) => {
        gitBtn.style.backgroundColor = mainColors["btnDropdown"]["hover"][i];
    });
    gitBtn.addEventListener("mouseleave", (e) => {
        gitBtn.style.backgroundColor = mainColors["btnDropdown"]["background"][i];
    });
    adjustSpacesBtn.style.color = mainColors["btnDropdown"]["color"][i];
    adjustSpacesBtn.style.backgroundColor = mainColors["btnDropdown"]["background"][i];
    adjustSpacesBtn.addEventListener("mouseenter", (e) => {
        adjustSpacesBtn.style.backgroundColor = mainColors["btnDropdown"]["hover"][i];
    });
    adjustSpacesBtn.addEventListener("mouseleave", (e) => {
        adjustSpacesBtn.style.backgroundColor = mainColors["btnDropdown"]["background"][i];
    });
    adjustFormattingBtn.style.color = mainColors["btnDropdown"]["color"][i];
    adjustFormattingBtn.style.backgroundColor = mainColors["btnDropdown"]["background"][i];
    adjustFormattingBtn.addEventListener("mouseenter", (e) => {
        adjustFormattingBtn.style.backgroundColor = mainColors["btnDropdown"]["hover"][i];
    });
    adjustFormattingBtn.addEventListener("mouseleave", (e) => {
        adjustFormattingBtn.style.backgroundColor = mainColors["btnDropdown"]["background"][i];
    });
    changeFontBtn.style.color = mainColors["btnDropdown"]["color"][i];
    changeFontBtn.style.backgroundColor = mainColors["btnDropdown"]["background"][i];
    changeFontBtn.addEventListener("mouseenter", (e) => {
        changeFontBtn.style.backgroundColor = mainColors["btnDropdown"]["hover"][i];
    });
    changeFontBtn.addEventListener("mouseleave", (e) => {
        changeFontBtn.style.backgroundColor = mainColors["btnDropdown"]["background"][i];
    });
    changeModeBtn.style.color = mainColors["btnDropdown"]["color"][i];
    changeModeBtn.style.backgroundColor = mainColors["btnDropdown"]["background"][i];
    changeModeBtn.addEventListener("mouseenter", (e) => {
        changeModeBtn.style.backgroundColor = mainColors["btnDropdown"]["hover"][i];
    });
    changeModeBtn.addEventListener("mouseleave", (e) => {
        changeModeBtn.style.backgroundColor = mainColors["btnDropdown"]["background"][i];
    });
    settingsBtn.style.color = mainColors["btnDropdown"]["color"][i];
    settingsBtn.style.backgroundColor = mainColors["btnDropdown"]["background"][i];
    settingsBtn.addEventListener("mouseenter", (e) => {
        settingsBtn.style.backgroundColor = mainColors["btnDropdown"]["hover"][i];
    });
    settingsBtn.addEventListener("mouseleave", (e) => {
        settingsBtn.style.backgroundColor = mainColors["btnDropdown"]["background"][i];
    });
    convertButton.style.color = mainColors["mainBtn"]["color"][i];
    convertButton.style.backgroundColor = mainColors["mainBtn"]["background"][i];
    convertButton.addEventListener("mouseenter", (e) => {
        convertButton.style.backgroundColor = mainColors["mainBtn"]["hover"][i];
    });
    convertButton.addEventListener("mouseleave", (e) => {
        convertButton.style.backgroundColor = mainColors["mainBtn"]["background"][i];
    });
    resetButton.style.color = mainColors["mainBtn"]["color"][i];
    resetButton.style.backgroundColor = mainColors["mainBtn"]["background"][i];
    resetButton.addEventListener("mouseenter", (e) => {
        resetButton.style.backgroundColor = mainColors["mainBtn"]["hover"][i];
    });
    resetButton.addEventListener("mouseleave", (e) => {
        resetButton.style.backgroundColor = mainColors["mainBtn"]["background"][i];
    });
    assignShortcutsBtn.style.color = mainColors["mainBtn"]["color"][i];
    assignShortcutsBtn.style.backgroundColor = mainColors["mainBtn"]["background"][i];
    assignShortcutsBtn.addEventListener("mouseenter", (e) => {
        assignShortcutsBtn.style.backgroundColor = mainColors["mainBtn"]["hover"][i];
    });
    assignShortcutsBtn.addEventListener("mouseleave", (e) => {
        assignShortcutsBtn.style.backgroundColor = mainColors["mainBtn"]["background"][i];
    });
    copyButton.style.color = mainColors["mainBtn"]["color"][i];
    copyButton.style.backgroundColor = mainColors["mainBtn"]["background"][i];
    copyButton.addEventListener("mouseenter", (e) => {
        copyButton.style.backgroundColor = mainColors["mainBtn"]["hover"][i];
    });
    copyButton.addEventListener("mouseleave", (e) => {
        copyButton.style.backgroundColor = mainColors["mainBtn"]["background"][i];
    });
    completionBtn.style.color = mainColors["mainBtn"]["color"][i];
    completionBtn.style.backgroundColor = mainColors["mainBtn"]["background"][i];
    completionBtn.addEventListener("mouseenter", (e) => {
        completionBtn.style.backgroundColor = mainColors["mainBtn"]["hover"][i];
    });
    completionBtn.addEventListener("mouseleave", (e) => {
        completionBtn.style.backgroundColor = mainColors["mainBtn"]["background"][i];
    });
    for (const button of symbolButtons) {
        button.style.color = mainColors["mainBtn"]["color"][i];
        button.style.backgroundColor = mainColors["mainBtn"]["background"][i];
        button.addEventListener("mouseenter", (e) => {
            button.style.backgroundColor = mainColors["mainBtn"]["hover"][i];
        });
        button.addEventListener("mouseleave", (e) => {
            button.style.backgroundColor = mainColors["mainBtn"]["background"][i];
        });
    };

    mistakesBox.style.color = mainColors["mistakes"][i];
    completionPopup.style.border = "1px solid " + mainColors["completion"]["border"][i];
    completionPopup.style.backgroundColor = mainColors["completion"]["border"][i];
    settingsBox.style.backgroundColor = mainColors["settingsBox"]["backgroundBackup"][i];
    settingsBox.style.backgroundColor = mainColors["settingsBox"]["background"][i];
    settingsContent.style.color = mainColors["settingsContent"]["color"][i];
    settingsContent.style.backgroundColor = mainColors["settingsContent"]["background"][i];
    resetSettingsButton.addEventListener("mouseenter", (e) => {
        resetSettingsButton.style.backgroundColor = mainColors["settingsContent"]["inputBtn"]["hover"][i];
    });
    resetSettingsButton.addEventListener("mouseleave", (e) => {
        resetSettingsButton.style.backgroundColor = mainColors["settingsContent"]["inputBtn"]["background"][i];
    });
    buildCommandsBtn.addEventListener("mouseenter", (e) => {
        buildCommandsBtn.style.backgroundColor = mainColors["settingsContent"]["inputBtn"]["hover"][i];
    });
    buildCommandsBtn.addEventListener("mouseleave", (e) => {
        buildCommandsBtn.style.backgroundColor = mainColors["settingsContent"]["inputBtn"]["background"][i];
    });
    changeShortcutBtn.addEventListener("mouseenter", (e) => {
        changeShortcutBtn.style.backgroundColor = mainColors["settingsContent"]["inputBtn"]["hover"][i];
    });
    changeShortcutBtn.addEventListener("mouseleave", (e) => {
        changeShortcutBtn.style.backgroundColor = mainColors["settingsContent"]["inputBtn"]["background"][i];
    });

    let j;
    for (j=0; j<settingsContentInp.length; j++) {
        if ((settingsContentInp[j].type == "number") || (settingsContentInp[j].type == "text")) {
            settingsContentInp[j].style.color = mainColors["settingsContent"]["input"]["color"][i];
            settingsContentInp[j].style.backgroundColor = mainColors["settingsContent"]["input"]["background"][i];
        } else if (settingsContentInp[j].type == "button") {
            settingsContentInp[j].style.color = mainColors["settingsContent"]["inputBtn"]["color"][i];
            settingsContentInp[j].style.backgroundColor = mainColors["settingsContent"]["inputBtn"]["background"][i];
        };
    };
    for (j=0; j<settingsContentSel.length; j++) {
        settingsContentSel[j].style.color = mainColors["settingsContent"]["input"]["color"][i];
        settingsContentSel[j].style.backgroundColor = mainColors["settingsContent"]["input"]["background"][i];
    };

    if (darkMode.checked) {
        titleDark.style.display = "inline-block";
        titleLight.style.display = "none";
        infoBtnDark.style.display = "inline-block";
        infoBtnDark.style.border = "none";
        infoBtnDark.style.float = "right";
        infoBtnDark.style.backgroundColor = mainColors["infoBtn"][i];
        infoBtnLight.style.display = "none";
        infoImgDark.style.display = "inline-block";
        infoImgDark.style.width = "15px";
        infoImgDark.style.height = "15px";
        infoImgDark.style.cursor = "default";
        infoImgDark.style.float = "right";
        infoImgLight.style.display = "none";
    } else {
        titleLight.style.display = "inline-block";
        titleDark.style.display = "none";
        infoBtnLight.style.display = "inline-block";
        infoBtnLight.style.border = "none";
        infoBtnLight.style.float = "right";
        infoBtnLight.style.backgroundColor = mainColors["infoBtn"][i];
        infoBtnDark.style.display = "none";
        infoImgLight.style.display = "inline-block";
        infoImgLight.style.width = "15px";
        infoImgLight.style.height = "15px";
        infoImgLight.style.cursor = "default";
        infoImgLight.style.float = "right";
        infoImgDark.style.display = "none";
    };
};

darkMode.addEventListener("click", (e) => {
    updateMainColors();
});

document.addEventListener("keydown", (keyPressed) => {
    // Listens for keydown to open completion popup, copy the input text or copy the output
    // The two shortcuts that work inside a page work here too, on what the popup holds:
    // background.js leaves them alone while the popup is open
    if (isShortcut(keyPressed, settingsCompleteShortcut.textContent) &&
        (textIn == document.activeElement)) {
        // Shows completion but closes the popup if the completion box is already opened
        keyPressed.preventDefault();
        getCompletion();
    } else if (isShortcut(keyPressed, settingsInlineShortcut.textContent)) {
        // Converting the page behind the popup is not what the user is looking at
        keyPressed.preventDefault();
        main();
    } else if (((keyPressed.key === setCopyInputLetter.value.toLowerCase()) || (keyPressed.key === setCopyInputLetter.value.toUpperCase())) && 
        (
        (keyPressed.altKey && ("Alt" === setCopyInputKey.value)) || 
        (keyPressed.ctrlKey && ("Ctrl" === setCopyInputKey.value)) || 
        (keyPressed.altKey && keyPressed.shiftKey && ("Alt+Shift" === setCopyInputKey.value)) ||
        (keyPressed.ctrlKey && keyPressed.shiftKey && ("Ctrl+Shift" === setCopyInputKey.value))
        )) {
        copyTextIn();
    } else if (((keyPressed.key === setCopyOutputLetter.value.toLowerCase()) || (keyPressed.key === setCopyOutputLetter.value.toUpperCase())) && 
        (
        (keyPressed.altKey && ("Alt" === setCopyOutputKey.value)) || 
        (keyPressed.ctrlKey && ("Ctrl" === setCopyOutputKey.value)) || 
        (keyPressed.altKey && keyPressed.shiftKey && ("Alt+Shift" === setCopyOutputKey.value)) ||
        (keyPressed.ctrlKey && keyPressed.shiftKey && ("Ctrl+Shift" === setCopyOutputKey.value))
        )) {
        copyTextOut();
    } else {
        // If any key is pressed while the completion popup is opened, it adjusts the suggestions
        // The word must be adjusted "by hand" because the eventListener is synchronous
        if (completionPopup.style.display === "inline-block") {
            if ((keyPressed.key === "ArrowDown") || (keyPressed.key === "ArrowUp")) {
                keyPressed.preventDefault();
                pickSuggestion(chosenSuggestion + ((keyPressed.key === "ArrowDown") ? 1 : -1));
            } else if (keyPressed.key === "Enter") {
                keyPressed.preventDefault();
                takeSuggestion();
            } else if (keyPressed.key === "Escape") {
                closeCompletion();
            } else if (keyPressed.key === "Backspace") {
                completionPopup.textContent = "";
                let word = findWord(textIn.value, textIn.selectionEnd - 1, "Backspace");
                completion(word);
            } else if (keyPressed.code === "Space") {
                closeCompletion();
            } else if (keyPressed.key.length === 1) {  // i.e. A letter
                completionPopup.textContent = "";
                let word = findWord(textIn.value, textIn.selectionEnd - 1, keyPressed.key);
                completion(word);
            } else if ((keyPressed.key === "ArrowRight") || (keyPressed.key === "ArrowLeft")) {
                completionPopup.textContent = "";
                const arrows = {"ArrowRight": 1, "ArrowLeft": -1};
                let word = findWord(textIn.value, (textIn.selectionEnd - 1 + arrows[keyPressed.key]));
                completion(word);
            };
        };
    };
});

//-----------------------------------------------------//


/** Build commands and operators **/

function buildNewCommand(stored=undefined) {
    // Called when 'buildCommandsBtn' is clicked, or with a command that was saved
    // Adds a new command to the 'commandsBuilt' table, on two rows kept together in a tbody:
    // the type, the name and the delete button, then the arguments and what it gives
    const darkModeInt = (darkMode.checked) ? 1 : 0;

    // A table shown as a block keeps the width of what is in it, and leaves the rest empty
    commandsBuilt.style.display = "table";

    // Curly and square brackets are used to mimic the style of \newcommand{}[]{}
    let curlyBracketsLeftCN = document.createElement("span");
    let curlyBracketsRightCN = document.createElement("span");
    let curlyBracketsLeftCA = document.createElement("span");
    let curlyBracketsRightCA = document.createElement("span");
    curlyBracketsLeftCN.textContent = "{";
    curlyBracketsRightCN.textContent = "}";
    curlyBracketsLeftCA.textContent = "{";
    curlyBracketsRightCA.textContent = "}";
    curlyBracketsLeftCN.style.display = "inline";
    curlyBracketsRightCN.style.display = "inline";
    curlyBracketsLeftCA.style.display = "inline";
    curlyBracketsRightCA.style.display = "inline";

    let command = document.createElement("tbody");
    command.className = "builtCommand";
    // An empty row first, so there is more room between two commands than between the two
    // rows of one. The rows are told apart by their class in popup_style.css
    let gap = document.createElement("tr");
    gap.className = "commandGap";
    let gapCell = document.createElement("td");
    gapCell.colSpan = 3;
    gap.appendChild(gapCell);
    let row1 = document.createElement("tr");
    row1.className = "commandMain";
    let row2 = document.createElement("tr");
    row2.className = "commandArgs";

    // This block builds the select form from which you can select what to build
    let typeInput = document.createElement("td");
    let selectCmdType = document.createElement("select");
    selectCmdType.className = "commandList commandType";
    let newCommandOpt = document.createElement("option");
    let renewCommandOpt = document.createElement("option");
    let declareMathOperatorOpt = document.createElement("option");
    let declareUnicodeCharacterOpt = document.createElement("option");
    newCommandOpt.text = "\\newcommand";
    newCommandOpt.value = "\\newcommand";
    renewCommandOpt.text = "\\renewcommand";
    renewCommandOpt.value = "\\renewcommand";
    declareMathOperatorOpt.text = "\\DeclareMathOperator";
    declareMathOperatorOpt.value = "\\DeclareMathOperator";
    declareUnicodeCharacterOpt.text = "\\DeclareUnicodeCharacter";
    declareUnicodeCharacterOpt.value = "\\DeclareUnicodeCharacter";
    selectCmdType.add(newCommandOpt);
    selectCmdType.add(renewCommandOpt);
    selectCmdType.add(declareMathOperatorOpt);
    selectCmdType.add(declareUnicodeCharacterOpt);
    selectCmdType.style.color = mainColors["settingsContent"]["input"]["color"][darkModeInt];
    selectCmdType.style.backgroundColor = mainColors["settingsContent"]["input"]["background"][darkModeInt];
    typeInput.appendChild(selectCmdType);
    row1.appendChild(typeInput);

    // newCommandName is the command name *to be* used
    let newCommandName = document.createElement("td");
    let inputNewCommandName = document.createElement("input");
    inputNewCommandName.type = "text";
    inputNewCommandName.className = "commandName";
    inputNewCommandName.style.color = mainColors["settingsContent"]["input"]["color"][darkModeInt];
    inputNewCommandName.style.backgroundColor = mainColors["settingsContent"]["input"]["background"][darkModeInt];
    inputNewCommandName.style.display = "inline";
    inputNewCommandName.style.width = "80%";
    newCommandName.appendChild(curlyBracketsLeftCN);
    newCommandName.appendChild(inputNewCommandName);
    newCommandName.appendChild(curlyBracketsRightCN);
    row1.appendChild(newCommandName);

    // Number of arguments, then the default value that makes the first one optional, as in
    // '\\newcommand{\\name}[2][default]{...}'. Left empty, every argument has to be given
    let numberArgsField = document.createElement("td");
    let numArgs = document.createElement("input");
    numArgs.type = "number";
    numArgs.className = "commandNumArgs";
    numArgs.value = "0";
    numArgs.min = "0";
    numArgs.max = "9";
    numArgs.step = "1";
    numArgs.title = "Number of arguments, used as #1, #2, ... in what it gives";
    numArgs.style.color = mainColors["settingsContent"]["input"]["color"][darkModeInt];
    numArgs.style.backgroundColor = mainColors["settingsContent"]["input"]["background"][darkModeInt];
    numArgs.style.width = "3em";
    numArgs.style.display = "inline";
    let optionalDefault = document.createElement("input");
    optionalDefault.type = "text";
    optionalDefault.className = "commandDefault";
    optionalDefault.placeholder = "default";
    optionalDefault.title = "Default value of #1, which makes it optional: written in square brackets when used";
    optionalDefault.style.color = mainColors["settingsContent"]["input"]["color"][darkModeInt];
    optionalDefault.style.backgroundColor = mainColors["settingsContent"]["input"]["background"][darkModeInt];
    optionalDefault.style.width = "4em";
    optionalDefault.style.display = "inline";
    const squareBracket = (text) => {
        let bracket = document.createElement("span");
        bracket.textContent = text;
        bracket.style.display = "inline";
        return bracket;
    };
    let defaultField = document.createElement("span");
    defaultField.append(squareBracket("["), optionalDefault, squareBracket("]"));
    // The fields are hidden rather than the cell, which keeps the background of the block
    let argsFields = document.createElement("span");
    argsFields.style.display = "inline";
    argsFields.append(squareBracket("["), numArgs, squareBracket("]"), defaultField);
    numberArgsField.appendChild(argsFields);
    row2.appendChild(numberArgsField);

    const showArgs = () => {
        // Only \newcommand and \renewcommand take arguments, and a default is for an argument
        const takesArgs = (selectCmdType.value === "\\newcommand") || (selectCmdType.value === "\\renewcommand");
        argsFields.style.visibility = (takesArgs) ? "visible" : "hidden";
        defaultField.style.display = (Number(numArgs.value) > 0) ? "inline" : "none";
    };
    selectCmdType.addEventListener("change", showArgs);
    numArgs.addEventListener("input", showArgs);

    // defaultCommandName is the *old* (or default) command
    let defaultCommandName = document.createElement("td");
    let inputDefaultCommandArg = document.createElement("input");
    inputDefaultCommandArg.type = "text";
    inputDefaultCommandArg.className = "commandOutput";
    inputDefaultCommandArg.style.color = mainColors["settingsContent"]["input"]["color"][darkModeInt];
    inputDefaultCommandArg.style.backgroundColor = mainColors["settingsContent"]["input"]["background"][darkModeInt];
    inputDefaultCommandArg.style.width = "80%";
    inputDefaultCommandArg.style.display = "inline";
    defaultCommandName.appendChild(curlyBracketsLeftCA);
    defaultCommandName.appendChild(inputDefaultCommandArg);
    defaultCommandName.appendChild(curlyBracketsRightCA);
    // Under the name and the delete button, so it has the room of both
    defaultCommandName.colSpan = 2;
    row2.appendChild(defaultCommandName);

    // Button used to delete the command (and remove the rows)
    let deleteCommand = document.createElement("td");
    let deleteCommandBtn = document.createElement("input");
    deleteCommandBtn.type = "button";
    deleteCommandBtn.value = "☒";
    deleteCommandBtn.style.fontSize = "18px";
    deleteCommandBtn.style.borderRadius = "6px";
    deleteCommandBtn.style.padding = "5px";
    deleteCommandBtn.style.color = mainColors["settingsContent"]["inputBtn"]["color"][darkModeInt];
    deleteCommandBtn.style.backgroundColor = mainColors["settingsContent"]["inputBtn"]["background"][darkModeInt];

    // Commented out since it leads to a bug. The color chosen now "sticks" to the button. Therefore, if the user changes 
    // the color mode, the button won't have the right color when hover.
    /*
    deleteCommandBtn.addEventListener("mouseenter", (e) => {
        deleteCommandBtn.style.backgroundColor = mainColors["settingsContent"]["inputBtn"]["hover"][darkModeInt];
    });
    deleteCommandBtn.addEventListener("mouseleave", (e) => {
        deleteCommandBtn.style.backgroundColor = mainColors["settingsContent"]["inputBtn"]["background"][darkModeInt];
    });
    */

    deleteCommandBtn.addEventListener("click", () => {
        // Delete the command, both of its rows
        command.remove();
        saveSoon();
    });

    deleteCommand.appendChild(deleteCommandBtn);
    row1.appendChild(deleteCommand);

    if (stored !== undefined) {
        selectCmdType.value = stored.type;
        inputNewCommandName.value = stored.newInput;
        // Saved before commands could take arguments, so it may have none
        numArgs.value = String(stored.numArgs ?? 0);
        optionalDefault.value = stored.optionalDefault ?? "";
        inputDefaultCommandArg.value = stored.output;
    };
    showArgs();

    command.append(gap, row1, row2);
    commandsBuilt.appendChild(command);
};

function storeCommands() {
    // Loops on all the commands and returns an array containing all the info
    // Called when MatTalX or the settings popup closes
    let commandsList = [];
    for (const group of commandsBuilt.tBodies) {
        const field = (name) => group.querySelector("." + name).value;
        if (field("commandName") !== "" && field("commandOutput") !== "") {
            const type = field("commandType");
            const takesArgs = (type === "\\newcommand") || (type === "\\renewcommand");
            const numArgs = (takesArgs) ? Number(field("commandNumArgs")) : 0;
            let command = {
                type : type,
                newInput : field("commandName"),
                numArgs : numArgs,
                output : field("commandOutput")
            };
            if ((numArgs > 0) && (field("commandDefault") !== "")) {
                command.optionalDefault = field("commandDefault");
            };
            commandsList.push(command);
        };
    };
    return commandsList;
};



//-----------------------------------------------------//


/** Completion box **/

function closeCompletion() {
    // Close and empties the completion popup
    completionPopup.style.display = "none";
    completionPopup.textContent = "";
    suggestions = [];
    chosenSuggestion = 0;
};

function pickSuggestion(i) {
    // Moves the highlight, the way the arrows do in the box drawn inside a page
    if (suggestions.length === 0) {
        return;
    };
    const darkModeInt = (darkMode.checked) ? 1 : 0;
    suggestions[chosenSuggestion].style.backgroundColor =
        mainColors["completion"]["backgroundTrTd"][darkModeInt];
    chosenSuggestion = (i + suggestions.length) % suggestions.length;
    suggestions[chosenSuggestion].style.backgroundColor =
        mainColors["suggestionChosen"][darkModeInt];
    suggestions[chosenSuggestion].scrollIntoView({block: "nearest"});
};

function takeSuggestion() {
    // Enter writes the command that is highlighted, which is what clicking it does
    if (suggestions.length > 0) {
        suggestions[chosenSuggestion].click();
    };
};

function getCompletion() {
    // Calls completion() with the word touching the cursor if the popup is closed, else it closes the popup
    if (completionPopup.style.display !== "inline-block") { 
        completionPopup.textContent = "";
        let word = findWord(textIn.value, textIn.selectionEnd - 1);
        completionPopup.style.display = "inline-block";
        completion(word);
    } else {
        closeCompletion();
    };
};


function completion(command) {
    // Outputs list of other commands that are similar to the one currently being written
    // What to suggest is decided in completion.js, which the page uses too, so the two
    // can't end up suggesting different things
    const btnBackColor = mainColors["completion"]["backgroundTrTd"][(darkMode.checked) ? 1 : 0];
    const btnFontColor = (darkMode.checked) ? "whitesmoke" : "black";
    const found = completionList(command, storeCommands(), changeFontButton.checked);
    suggestions = [];
    chosenSuggestion = 0;

    if ((found.note === null) && (found.matches.length === 0)) {
        closeCompletion();
        return;
    };
    if (found.note !== null) {
        let row = completionPopup.insertRow(-1);
        let cell = row.insertCell(0);
        cell.textContent = found.note;
        cell.style.color = btnFontColor;
        return;
    };

    for (const suggestion of found.matches) {
        // Puts commands in button form, so they can be clicked on to replace the command being written
        let row = completionPopup.insertRow(-1);
        let cell = row.insertCell(0);
        let btn = document.createElement("button");
        btn.textContent = suggestion.label;   // The command and what it gives
        btn.value = suggestion.insert;        // What gets written, which is not the same

        // Button style
        btn.style.width = "240px";  // Would be cleaner with something like 'fit-content', but is way to slow
        btn.style.height = "17px";
        btn.style.textAlign = "left";
        btn.style.overflow = "hidden";
        btn.style.whiteSpace = "nowrap";
        btn.style.backgroundColor = btnBackColor
        btn.style.border = "1px solid " + btnBackColor;
        btn.style.color = btnFontColor;
        btn.style.borderRadius = "3px";
        btn.type = "button";

        cell.style.border = "1px solid " + btnBackColor;
        cell.style.backgroundColor = btnBackColor;

        // Complete the command if the user clicks on that command
        btn.addEventListener("click", () => {
            textIn.value = semiAutoCompletion(textIn.value, textIn.selectionEnd, btn.value);
            closeCompletion();
            textIn.focus();
        });

        cell.appendChild(btn);
        suggestions.push(btn);
    };
    pickSuggestion(0);
};


//-----------------------------------------------------//



function main() {
    // Takes the original text (input) and outputs the new one, with the converted symbols
    // Everything the conversion needs to know is passed to core.js as settings

    messageRead();
    const result = convert(textIn.value + " ", conversionSettings(settingsFromBox()));

    textOut.value = result.text;
    textOut.disabled = false;
    showErrors(result.errors);
};