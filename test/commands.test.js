/*
    Checks the commands and operators a user can build in the settings box
*/

import test from "node:test";
import assert from "node:assert/strict";
import { convert } from "../common/core.js";

const withCommands = (customCommands) => (text) =>
    convert(text + " ", {mathMode: false, customCommands}).text;

test("\\newcommand adds a command", () => {
    const run = withCommands([{type: "\\newcommand", newInput: "\\RR", output: "\\mathbb{R}"}]);
    // One space, the same as the '\\mathbb{R}' it is defined as would give. The space
    // that ends the output in buildAllCommands is there to close the command, not to be
    // part of it
    assert.equal(run("$\\RR$"), "ℝ ");
});

test("\\newcommand refuses a name that already exists", () => {
    const result = convert("$\\alpha$ ", {mathMode: false,
        customCommands: [{type: "\\newcommand", newInput: "\\alpha", output: "\\beta"}]});
    assert.equal(result.text, "𝛼 ");
    assert.ok(result.errors.includes("already defined"));
});

test("a command the user got wrong is reported every time, not only the first", () => {
    // The dictionary is built once and kept, so what was said while building it has to be
    // said again on the conversions that reuse it
    const settings = {mathMode: false,
        customCommands: [{type: "\\newcommand", newInput: "\\alpha", output: "\\beta"}]};
    for (let time=1; time<=3; time++) {
        assert.ok(convert("$\\alpha$ ", settings).errors.includes("already defined"),
            "nothing was reported on conversion number " + time);
    };
});

test("what the dictionary holds follows the settings, kept or not", () => {
    // Two conversions in a row with different settings must not share a dictionary
    const greek = (mathFont) => convert("$\\alpha$ ", {mathMode: false, mathFont: mathFont}).text;
    assert.equal(greek(true), "\u{1D6FC} ");
    assert.equal(greek(false), "\u03B1 ");
    assert.equal(greek(true), "\u{1D6FC} ");
    const own = (output) => convert("$\\RR$ ", {mathMode: false,
        customCommands: [{type: "\\newcommand", newInput: "\\RR", output: output}]}).text;
    assert.equal(own("\\mathbb{R}"), "ℝ ");
    assert.equal(own("\\mathbb{Q}"), "ℚ ");
});

test("a built command gives what the command it is defined as gives", () => {
    // The trailing space that closes the output used to be kept in the value, which made
    // it two characters wide: 'x^\\bb' could then find no superscript and came back as
    // 'x^{𝛽}' where '\\beta' itself gives '𝑥ᵝ'
    const built = withCommands([
        {type: "\\renewcommand", newInput: "\\bb", output: "\\beta"},
        {type: "\\newcommand", newInput: "\\RR", output: "\\mathbb{R}"}
    ]);
    const native = withCommands([]);
    for (const [own, defined] of [
        ["$\\bb$", "$\\beta$"],
        ["$x^\\bb$", "$x^\\beta$"],
        ["$x_\\bb$", "$x_\\beta$"],
        ["$\\hat{\\bb}$", "$\\hat{\\beta}$"],
        ["$\\RR$", "$\\mathbb{R}$"],
        ["$a\\RR b$", "$a\\mathbb{R} b$"]
    ]) {
        assert.equal(built(own), native(defined),
            own + " should give what " + defined + " gives");
    };
});

test("\\renewcommand overrides an existing command", () => {
    const run = withCommands([{type: "\\renewcommand", newInput: "\\alpha", output: "\\beta"}]);
    assert.equal(run("$\\alpha$"), "𝛽 ");
});

test("\\DeclareUnicodeCharacter takes a code point", () => {
    const run = withCommands([{type: "\\DeclareUnicodeCharacter", newInput: "\\snow", output: "\\u2744"}]);
    assert.equal(run("$\\snow$"), "❄ ");
});

test("a built command can be used more than once", () => {
    const run = withCommands([{type: "\\newcommand", newInput: "\\RR", output: "\\mathbb{R}"}]);
    assert.equal(run("$\\RR \\times \\RR$"), "ℝ × ℝ ");
});

// A command the user built with arguments, as the settings box saves it
const withArgs = (newInput, numArgs, output, optionalDefault) =>
    ({type: "\\newcommand", newInput, numArgs, output, optionalDefault});

test("a command with arguments gives what it stands for", () => {
    const commands = [
        withArgs("\\norm", 1, "\\|#1\\|"),
        withArgs("\\vb", 1, "\\mathbf{#1}"),
        withArgs("\\inner", 2, "\\langle #1, #2 \\rangle"),
        withArgs("\\sq", 1, "#1^2")
    ];
    const built = withCommands(commands);
    const native = withCommands([]);
    for (const [own, written] of [
        ["$\\norm{x}$", "$\\|x\\|$"],
        ["$\\norm{\\alpha}$", "$\\|\\alpha\\|$"],
        ["$\\norm{x+y}^2$", "$\\|x+y\\|^2$"],
        ["$\\norm{\\frac{a}{b}}$", "$\\|\\frac{a}{b}\\|$"],
        // What is given is converted where it lands, not before: '\\mathbf' gets the
        // letter, not the '𝑥' it would have become on its own
        ["$\\vb{x}$", "$\\mathbf{x}$"],
        ["$\\vb{\\alpha}$", "$\\mathbf{\\alpha}$"],
        ["$\\inner{u}{v}$", "$\\langle u, v \\rangle$"],
        ["$\\sq{x}$", "$x^2$"]
    ]) {
        const result = convert(own + " ", {mathMode: false, customCommands: commands});
        assert.equal(result.errors, "", own + " should convert without a mistake");
        assert.equal(built(own), native(written), own + " should give what " + written + " gives");
    };
});

test("a command with arguments takes them the way LaTeX does", () => {
    const run = withCommands([withArgs("\\norm", 1, "\\|#1\\|"), withArgs("\\pair", 2, "(#1,#2)")]);
    const native = withCommands([]);
    // Without curly brackets, the argument is the next character or command
    assert.equal(run("$\\norm x$"), native("$\\|x\\|$"));
    assert.equal(run("$\\norm\\alpha$"), native("$\\|\\alpha\\|$"));
    assert.equal(run("$\\pair ab$"), native("$(a,b)$"));
    // Spaces between a command and its arguments mean nothing
    assert.equal(run("$\\pair {a} {b}$"), native("$(a,b)$"));
    // Every use gets its own arguments
    assert.equal(run("$\\norm{a} + \\norm{b}$"), native("$\\|a\\| + \\|b\\|$"));
    // Saved by a version that had no 'numArgs' in the settings, so a number may be text
    assert.equal(withCommands([withArgs("\\pair", "2", "(#1,#2)")])("$\\pair{a}{b}$"), native("$(a,b)$"));
});

test("a command with arguments can use another one, and be used by one", () => {
    const run = withCommands([
        withArgs("\\vb", 1, "\\mathbf{#1}"),
        withArgs("\\norm", 1, "\\|#1\\|"),
        withArgs("\\nv", 0, "\\norm{\\vb{v}}")
    ]);
    const native = withCommands([]);
    assert.equal(run("$\\norm{\\vb{x}}$"), native("$\\|\\mathbf{x}\\|$"));
    assert.equal(run("$\\nv$"), native("$\\|\\mathbf{v}\\|$"));
});

test("the first argument can be optional, with a default value", () => {
    // '\\newcommand{\\pow}[2][2]{#2^{#1}}' in LaTeX
    const run = withCommands([withArgs("\\pow", 2, "#2^{#1}", "2")]);
    const native = withCommands([]);
    assert.equal(run("$\\pow{x}$"), native("$x^{2}$"));
    assert.equal(run("$\\pow[3]{x}$"), native("$x^{3}$"));
    assert.equal(run("$\\pow[n+1]{\\alpha}$"), native("$\\alpha^{n+1}$"));
    // Curly brackets inside the square ones are part of the argument
    assert.equal(run("$\\pow[\\frac{1}{2}]{x}$"), native("$x^{\\frac{1}{2}}$"));
    // An empty default is no default: the first argument is a usual one
    assert.equal(withCommands([withArgs("\\pow", 2, "#2^{#1}", "")])("$\\pow{3}{x}$"), native("$x^{3}$"));
});

test("a command with arguments says what is wrong with it", () => {
    const errors = (commands, text) => convert(text + " ", {mathMode: false, customCommands: commands}).errors;
    assert.ok(errors([withArgs("\\pair", 2, "(#1,#2)")], "$\\pair{a}$").includes("Missing arguments: 1 instead of 2"));
    assert.ok(errors([withArgs("\\foo", 1, "#2")], "$x$").includes("uses #2 but takes only 1 argument"));
    assert.ok(errors([withArgs("\\foo", 10, "#1")], "$x$").includes("from 0 to 9 arguments"));
    assert.ok(errors([withArgs("\\alpha", 1, "#1")], "$x$").includes("already defined"));
    assert.ok(errors([withArgs("\\foo", 1, "#1"), withArgs("\\foo", 0, "b")], "$x$").includes("already defined"));
    // A command that uses itself stops instead of freezing the page
    assert.ok(errors([withArgs("\\loop", 1, "\\loop{#1}")], "$\\loop{x}$").includes("Does it use itself?"));
});

test("\\renewcommand can give arguments to a command, or take them away", () => {
    const native = withCommands([]);
    const renew = (newInput, numArgs, output) => ({type: "\\renewcommand", newInput, numArgs, output});
    assert.equal(withCommands([renew("\\hat", 1, "\\tilde{#1}")])("$\\hat{a}$"), native("$\\tilde{a}$"));
    assert.equal(withCommands([withArgs("\\foo", 1, "#1#1"), renew("\\foo", 0, "b")])("$\\foo$"), native("$b$"));
});

test("only \\newcommand and \\renewcommand take arguments", () => {
    // The settings box keeps the number when another type is picked, which must not matter
    const result = convert("$\\Ex{X}$ ", {mathMode: false, customCommands:
        [{type: "\\DeclareMathOperator", newInput: "\\Ex", numArgs: 2, output: "E"}]});
    assert.equal(result.text, "𝐸[𝑋] ");
    assert.equal(result.errors, "");
});
