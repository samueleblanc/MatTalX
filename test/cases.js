/*
    Conversion cases used by parser.test.js

    Each case is {in, out} and optionally {settings}, which is merged into the
    defaults of core.js. Every case runs with math mode off, so \$...\$ delimits math.
    These are meant to stay readable: the exhaustive coverage is in snapshot.json
*/

export const cases = [
    // --- sentences ---
    { in: "Let $A \\in M_{mxn}(K)$ be a matrix",
      out: "Let 𝐴 ∈ 𝑀ₘₓₙ(𝐾) be a matrix " },
    { in: "$f:\\mathbb{R} \\rightarrow \\mathbb{R} ; x \\mapsto f(x) \\coloneqq x^{2}$",
      out: "𝑓∶ℝ → ℝ;𝑥 ⟼ 𝑓(𝑥) ≔ 𝑥² " },
    { in: "Let $f$ be a function such that $f(x) \\geq 0 \\forall x \\in \\mathbb{Z}$",
      out: "Let 𝑓 be a function such that 𝑓(𝑥) ≥ 0∀𝑥 ∈ ℤ " },
    { in: "$\\mathbf{\\mathfrak{abc}}$",
      out: "𝖆𝖇𝖈 " },
    { in: "curl written as $\\nabla \\times \\mathbf{F}$",
      out: "curl written as ∇ × 𝑭 " },
    { in: "$\\sqrt{\\sqrt[3]{\\sqrt[4]{\\cdots\\sqrt[n]{n}}}}$",
      out: "√∛∜(⋯ⁿ√𝑛) " },
    { in: "Bien s\\^{u}r, $\\frac{1}{2}$ est rationnelle. De plus, $\\frac{\\frac{\\frac{1}{2}}{2}}{2}$ l'est aussi.",
      out: "Bien sûr, ¹∕₂ est rationnelle. De plus, ((¹∕₂/2)/2) l'est aussi. " },
    { in: "$n!$ grows fast, but less so than $n \\uparrow\\uparrow\\uparrow n$",
      out: "𝑛! grows fast, but less so than 𝑛↑↑↑𝑛 " },
    { in: "\\textbf{Proposition}: Let $a \\in \\mathbb{R}$, then $a \\leq x  \\forall x \\in \\emptyset$",
      out: "𝗣𝗿𝗼𝗽𝗼𝘀𝗶𝘁𝗶𝗼𝗻: Let 𝑎 ∈ ℝ, then 𝑎 ≤ 𝑥∀𝑥 ∈ ∅ " },
    { in: "$\\mathbb{P}(X \\geq \\alpha) \\leq \\frac{\\mathbb{E}[X]}{\\alpha}$",
      out: "ℙ(𝑋 ≥ 𝛼) ≤ (𝔼[𝑋]/𝛼) " },
    { in: "$\\mathrm{CO}_{2} \\rightarrow \\overset{:}{\\underset{:}{\\mathrm{O}}}{=}\\mathrm{C}{=}\\overset{:}{\\underset{:}{\\mathrm{O}}}$",
      out: "CO₂ → Ö̤=C=Ö̤ " },
    // --- braceless superscript and subscript ---
    { in: "$x^2 + y_1$ is shorter than $x^{2} + y_{1}$",
      out: "𝑥² + 𝑦₁ is shorter than 𝑥² + 𝑦₁ " },
    { in: "$\\sum_i a_i \\leq \\int_0^1 f$",
      out: "∑ᵢ𝑎ᵢ ≤ ∫₀¹𝑓 " },
    { in: "$e^x$ and $a_i$",
      out: "𝑒ˣ and 𝑎ᵢ " },
    { in: "$x^2n$",
      out: "𝑥²𝑛 " },
    { in: "$x^-1$",
      out: "𝑥⁻1 " },
    { in: "$x^(a)$",
      out: "𝑥⁽𝑎) " },
    { in: "x^2 outside math mode",
      out: "x^2 outside math mode " },
    // --- curly brackets when the symbol does not exist in unicode ---
    { in: "$x^{Y}$ and $x_{ab}$",
      out: "𝑥^{𝑌} and 𝑥_{𝑎𝑏} " },
    { in: "$x^{x^x}$",
      out: "𝑥^{𝑥ˣ} " },
    { in: "$x^{x^{x^x}}$",
      out: "𝑥^{𝑥^{𝑥ˣ}} " },
    { in: "$x^{\\alpha}$",
      out: "𝑥^{𝛼} " },
    // --- math mode delimiters ---
    { in: "Let \\(f(x) = x^2\\) be a function",
      out: "Let 𝑓(𝑥) = 𝑥² be a function " },
    { in: "a \\(x\\) b and $y$",
      out: "a 𝑥 b and 𝑦 " },
    { in: "\\(\\sum_i a_i \\leq \\int_0^1 f\\)",
      out: "∑ᵢ𝑎ᵢ ≤ ∫₀¹𝑓 " },
    { in: "x\\)",
      out: "x\\) " },                             // A ')' that closes nothing is left alone
    { in: "I want to write an integral $\\int f(x)dx for fun",
      out: "I want to write an integral ∫𝑓(𝑥)𝑑𝑥𝑓𝑜𝑟𝑓𝑢𝑛" },   // Math mode left open is closed at the end
    { in: "\\(x^2",
      out: "𝑥²" },
    { in: "\\[x^2\\]",
      out: "\u000A𝑥²\u000A " },                  // '\\[' still skips a line, '\\(' doesn't

    // --- text that can't be converted is shown as it was written ---
    { in: "Here is a command: $\\oingt$",
      out: "Here is a command: \\oingt " },
    { in: "$\\mathbf{\\oingt}$",
      out: "\\mathbf{\\oingt} " },                 // The command is kept whole, not just what failed
    { in: "$\\oingt{\\alpha}$",
      out: "\\oingt{𝛼} " },                     // An unknown command keeps its converted argument
    { in: "$\\mathbf{\\oingt{\\alpha}}$",
      out: "\\mathbf{\\oingt{𝛼}} " },
    { in: "$a \\oingt b$",
      out: "𝑎\\oingt𝑏 " },
    { in: "café — 90%",
      out: "café — 90% " },                     // Characters MatTalX doesn't know are left alone
    { in: "$\\hspace{a}$",
      out: "\\hspace{𝑎} " },

    // --- settings ---
    { in: "$\\alpha x$",
      out: "αx ",
      settings: {"mathFont":false} },
    { in: "$a ; b$",
      out: "𝑎 ; 𝑏 ",
      settings: {"adjustSpaces":false} },
    { in: "x^2",
      out: "𝑥²",
      settings: {"mathMode":true} },
    // --- spaces and missing curly brackets ---
    // As in LaTeX, a command takes the first thing that follows it as its argument,
    // however many spaces the user left in between
    { in: "$\\mathbf {x}$",
      out: "\u{1D499} " },
    { in: "$\\mathbf  {x}$",
      out: "\u{1D499} " },
    { in: "$\\mathbf x$",
      out: "\u{1D499} " },
    { in: "$\\mathbf \\alpha$",
      out: "\u{1D736} " },
    { in: "$x^ {2}$",
      out: "\u{1D465}\u00B2 " },
    { in: "$x^ 2$",
      out: "\u{1D465}\u00B2 " },
    { in: "$\\sqrt[3] x$",
      out: "\u221B\u{1D465} " },
    // Only the first thing after the command, so the rest of the line is left alone
    { in: "$\\sqrt x + y$",
      out: "\u221A\u{1D465} + \u{1D466} " },
    { in: "\\textbf {abc}",
      out: "\u{1D5EE}\u{1D5EF}\u{1D5F0} " },
    { in: "\\textbf abc",
      out: "\u{1D5EE}bc " },
    // A command MatTalX doesn't know is not given an argument it wasn't written with,
    // but the space before the one it was written with means nothing either
    { in: "$\\oingt {x}$",
      out: "\\oingt{\u{1D465}} " },
    { in: "$a {b}$",
      out: "\u{1D44E}\u{1D44F} " },

    // --- commands whose name is punctuation ---
    // As in LaTeX, a backslash followed by something that isn't a letter is a command two
    // characters long, so what comes next is its argument and not part of its name:
    // "\'e", "\' e" and "\'{e}" are three ways of writing the same thing
    { in: "caf\\'e",
      out: "cafe\u0301 " },
    { in: "\\'e",
      out: "e\u0301 " },
    { in: "\\' e",
      out: "e\u0301 " },
    { in: "\\'{e}",
      out: "e\u0301 " },
    { in: "n\\\"aive",
      out: "na\u0308ive " },
    { in: "r\\^ole",
      out: "ro\u0302le " },
    { in: "\\`a la",
      out: "a\u0300 la " },
    { in: "\\'E",
      out: "E\u0301 " },
    { in: "\\.e",
      out: "e\u0307 " },
    { in: "\\=e",
      out: "e\u0304 " },
    { in: "\\~n",
      out: "n\u0303 " },
    // Accents still stack, written the way LaTeX stacks them
    { in: "\\'{\\'{e}}",
      out: "e\u0301\u0301 " },
    // The ones that are a symbol rather than an accent lose their backslash the same way
    { in: "50\\%",
      out: "50% " },
    { in: "\\#tag",
      out: "#tag " },
    // In math mode the spacing commands are read the same way, argument or not
    { in: "$a\\:b$",
      out: "\u{1D44E} \u{1D44F} " },
    { in: "$a\\;b$",
      out: "\u{1D44E}  \u{1D44F} " },
    { in: "$a\\!b$",
      out: "\u{1D44E}\u{1D44F} " },
    // The same characters after a name still end it, which is what they were there for
    { in: "$\\alpha'$",
      out: "\u{1D6FC}\u2032 " },
    { in: "$\\not=$",
      out: "=\u0338 " },
    // "\\," is the one space that isn't counted in ordinary ones
    { in: "$x\\,y$",
      out: "\u{1D465}\u2009\u{1D466} " },
    { in: "$\\int f(x)\\,dx$",
      out: "\u222B\u{1D453}(\u{1D465})\u2009\u{1D451}\u{1D465} " },
    // LaTeX takes it outside math mode too, where it separates a number from its unit
    { in: "10\\,000",
      out: "10\u2009000 " },
    { in: "5\\,kg",
      out: "5\u2009kg " },
    // A comma still ends a name when it isn't the whole of one
    { in: "$\\alpha,\\beta$",
      out: "\u{1D6FC},\u{1D6FD} " },
    // A space or a newline after the backslash still writes a backslash
    { in: "$x\\ y$",
      out: "\u{1D465}\\\u{1D466} " },

    // --- commands built by the user ---
    { in: "$x \\in \\RR$",
      out: "𝑥 ∈ ℝ ",
      settings: {"customCommands":[{"type":"\\newcommand","newInput":"\\RR","output":"\\mathbb{R}"}]} },
    { in: "$\\alpha$",
      out: "𝛽 ",
      settings: {"customCommands":[{"type":"\\renewcommand","newInput":"\\alpha","output":"\\beta"}]} },
    { in: "$\\Aut{G}$",
      out: "𝐴𝑢𝑡[𝐺] ",
      settings: {"customCommands":[{"type":"\\DeclareMathOperator","newInput":"\\Aut","output":"Aut"}]} },
];
