/*
    Checks that MatTalX converts the cases of cases.js the way it should
*/

import test from "node:test";
import assert from "node:assert/strict";
import { convert, oldNames } from "../common/core.js";
import { cases } from "./cases.js";

test("conversion cases", async (t) => {
    for (const testCase of cases) {
        await t.test(testCase.in, () => {
            const result = convert(testCase.in + " ", {mathMode: false, ...testCase.settings});
            assert.equal(result.text, testCase.out);
        });
    };
});

test("errors are returned instead of written to a box", () => {
    assert.equal(convert("$x \\in \\mathbb{R}$ ", {mathMode: false}).errors, "");
    assert.ok(convert("$\\notacommand$ ", {mathMode: false}).errors.includes("\\notacommand"));
});

test("a command that can't be converted is still reported, not only shown", () => {
    // The output shows the command, but the box under it must still say what went wrong
    const result = convert("$\\oingt$ ", {mathMode: false});
    assert.equal(result.text, "\\oingt ");
    assert.ok(result.errors.includes("\\oingt"));
});

test("a failing argument keeps the command around it, in the output and in the errors", () => {
    const result = convert("$\\mathbf{\\oingt}$ ", {mathMode: false});
    assert.equal(result.text, "\\mathbf{\\oingt} ");
    assert.ok(result.errors.includes("\"\\oingt\""), "the command itself must be reported");
    assert.ok(result.errors.includes("\\mathbf{\\oingt}"), "the whole command must be reported too");
});

test("nothing that failed leaks the internal mark into the output", () => {
    for (const text of ["$\\oingt$ ", "$\\mathbf{\\oingt}$ ", "$\\hspace{a}$ ", "café ", "$\\frac{1}$ "]) {
        const result = convert(text, {mathMode: false});
        assert.ok(!result.text.includes("\uE000"), "a mark survived in " + JSON.stringify(result.text));
        assert.ok(!result.errors.includes("\uE000"), "a mark survived in the errors of " + JSON.stringify(text));
    };
});

test("a spacing command inside a fraction is kept, and never reported", () => {
    // Both forms of a fraction write the space out, so there is nothing to warn about.
    // What used to be reported here named the wrong command, fired for "\\:" alone and
    // not for "\\;" or "\\quad", and fired even for "\\hspace", which was the advice it gave
    for (const text of ["$\\frac{a\\:b}{c}$ ", "$\\frac{a\\;b}{c}$ ", "$\\frac{a\\quad b}{c}$ ",
                        "$\\frac{a\\hspace{1}b}{c}$ ", "$\\frac{1\\:2}{3}$ ", "$\\frac{a}{b\\:c}$ "]) {
        const result = convert(text, {mathMode: false});
        assert.equal(result.errors, "", text + "must convert without a mistake");
        assert.ok(result.text.includes(" "), "the space itself must survive");
    };
});

test("a break of MatTalX's own is trimmed without disturbing the marks around it", () => {
    // The three things the trim has to leave alone. It reads the marks rather than the
    // text they become, so a space somebody asked for survives a break on either side of
    // the "$", and "\\!" still takes away a space that "\\:" asked for
    assert.equal(convert("$a\\\\\\hspace{2}b$ ", {mathMode: false}).text, "\u{1D44E}\u000A  \u{1D44F} ");
    assert.equal(convert("a\\\\\\hspace{2}b ", {mathMode: false}).text, "a\u000A  b ");
    assert.equal(convert("$a\\:\\!b$ ", {mathMode: false}).text, "\u{1D44E}\u{1D44F} ");
    // "{b}" is "\\!b\\!", which must not reach out past the "$" and eat the word gap
    assert.equal(convert("$a {b}$ x ", {mathMode: false}).text, "\u{1D44E}\u{1D44F} x ");
});

test("a conversion does not keep the errors of the previous one", () => {
    convert("$\\notacommand$ ", {mathMode: false});
    assert.equal(convert("$\\alpha$ ", {mathMode: false}).errors, "");
});

test("\\today gives today's date", () => {
    // Kept out of the snapshot, since its output changes every day
    const result = convert("\\today ", {mathMode: false});
    assert.match(result.text, /^[A-Z][a-z]+ \d{1,2}, \d{4} $/);
    assert.ok(result.text.includes(String(new Date().getFullYear())));
    assert.equal(result.errors, "");
});

test("math mode left open is still reported", () => {
    // The text is converted as if math mode had been closed, but the user is told about it
    const result = convert("an integral $\\int f(x)dx for fun ", {mathMode: false});
    assert.ok(result.text.includes("\u222b"), "the integral must still be converted");
    assert.ok(result.errors.includes("Math mode was not closed"));
});

test("core.js never touches the DOM", () => {
    // Runs in node, so anything reaching for document or window would already have thrown
    assert.equal(typeof globalThis.document, "undefined");
    assert.equal(convert("$x^2$ ", {mathMode: false}).text, "𝑥² ");
});

test("a command that was once misspelled still converts", () => {
    // '\\longrightsquiglearrow' was the name until 3.0.0, and someone's saved text may
    // still hold it, so it keeps working while '\\longrightsquigarrow' is the one to use
    assert.equal(convert("$\\longrightsquigarrow$ ", {mathMode: false}).text, "\u27FF ");
    for (const old of Object.keys(oldNames)) {
        const result = convert("$" + old + "$ ", {mathMode: false});
        assert.equal(result.errors, "", old + " no longer converts");
        assert.equal(result.text, oldNames[old] + " ");
    };
});

test("a backslash and punctuation that means nothing is reported, not left in the text", () => {
    // These used to end the command name without being part of it, so the backslash
    // became a token of its own, converted to a backslash, and said nothing: the user
    // got a stray '\' in their message and never heard about it
    // '|' is not in the list: '\|' is LaTeX's name for the double bar, so it converts
    for (const character of ["/", "-", "+", "<", ">", "?"]) {
        const result = convert("$x\\" + character + "y$ ", {mathMode: false});
        assert.ok(result.errors.includes("\\" + character),
                  "'\\" + character + "' must be reported: " + JSON.stringify(result.errors));
    };
});

test("a space or a newline after a backslash still writes a backslash", () => {
    // Which is what tells the two lists of stoppers apart, so it is worth saying
    assert.equal(convert("$x\\ y$ ", {mathMode: false}).errors, "");
    assert.ok(convert("$x\\ y$ ", {mathMode: false}).text.includes("\\"));
});

test("\\emph turns emphasis on and off, rather than only on", () => {
    // On upright text it is \\textit, but a second one inside the first comes back,
    // which is what makes it \\emph and not an alias
    const run = (text) => convert(text + " ", {mathMode: false}).text;
    assert.equal(run("\\emph{abc}"), "\u{1D622}\u{1D623}\u{1D624} ");
    assert.equal(run("\\textit{abc}"), run("\\emph{abc}"));
    assert.equal(run("\\emph{\\emph{abc}}"), "abc ");
    assert.equal(run("\\emph{\\textit{abc}}"), "abc ");

    // Inside bold it emphasises without losing the weight, whichever way round it is
    // written, and a second one gives the weight back on its own
    assert.equal(run("\\emph{\\textbf{abc}}"), "\u{1D656}\u{1D657}\u{1D658} ");
    assert.equal(run("\\textbf{\\emph{abc}}"), run("\\emph{\\textbf{abc}}"));
    assert.equal(run("\\emph{\\emph{\\textbf{abc}}}"), run("\\textbf{abc}"));
    assert.equal(convert("\\emph{\\emph{\\textbf{abc}}} ", {mathMode: false}).errors, "");

    // In maths the letters are already slanted, so emphasising them stands them up
    assert.equal(convert("$\\emph{abc}$ ", {mathMode: false}).text, "abc ");
});
