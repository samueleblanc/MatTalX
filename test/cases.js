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
      out: "𝑓∶ℝ → ℝ;𝑥 ↦ 𝑓(𝑥) ≔ 𝑥² " },
    { in: "Let $f$ be a function such that $f(x) \\geq 0 \\forall x \\in \\mathbb{Z}$",
      out: "Let 𝑓 be a function such that 𝑓(𝑥) ≥ 0∀𝑥 ∈ ℤ " },
    { in: "$\\mathbf{\\mathfrak{abc}}$",
      out: "𝖆𝖇𝖈 " },
    { in: "curl written as $\\nabla \\times \\mathbf{F}$",
      out: "curl written as ∇ × 𝑭 " },
    { in: "$\\sqrt{\\sqrt[3]{\\sqrt[4]{\\cdots\\sqrt[n]{n}}}}$",
      out: "√∛∜(⋯ⁿ√𝑛) " },
    { in: "Bien s\\^{u}r, $\\frac{1}{2}$ est rationnelle. De plus, $\\frac{\\frac{\\frac{1}{2}}{2}}{2}$ l'est aussi.",
      out: "Bien sûr, ¹∕₂ est rationnelle. De plus, ((¹∕₂)/2)/2 l'est aussi. " },
    { in: "$n!$ grows fast, but less so than $n \\uparrow\\uparrow\\uparrow n$",
      out: "𝑛! grows fast, but less so than 𝑛↑↑↑𝑛 " },
    { in: "\\textbf{Proposition}: Let $a \\in \\mathbb{R}$, then $a \\leq x  \\forall x \\in \\emptyset$",
      out: "𝗣𝗿𝗼𝗽𝗼𝘀𝗶𝘁𝗶𝗼𝗻: Let 𝑎 ∈ ℝ, then 𝑎 ≤ 𝑥∀𝑥 ∈ ∅ " },
    { in: "$\\mathbb{P}(X \\geq \\alpha) \\leq \\frac{\\mathbb{E}[X]}{\\alpha}$",
      out: "ℙ(𝑋 ≥ 𝛼) ≤ 𝔼[𝑋]/𝛼 " },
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
    // --- fractions written on one line ---
    // brackets go around the parts, never around the whole fraction
    { in: "$\\frac{a+b}{c}$",
      out: "(𝑎 + 𝑏)/𝑐 " },
    { in: "$\\frac{a}{b+c}$",
      out: "𝑎/(𝑏 + 𝑐) " },
    { in: "$\\frac{a+b}{c+d}$",
      out: "(𝑎 + 𝑏)/(𝑐 + 𝑑) " },
    { in: "$\\frac{a}{b}$",
      out: "𝑎/𝑏 " },
    // a slash and an implied product bind equally, left to right, so
    { in: "$\\frac{ab}{c}$",
      out: "𝑎𝑏/𝑐 " },
    // 'ab/c' is already '(ab)/c' while 'a/bc' is not 'a/(bc)'
    { in: "$\\frac{ab}{cd}$",
      out: "𝑎𝑏/(𝑐𝑑) " },
    // a word takes what follows as its argument, so it is shut in
    { in: "$\\frac{\\log n}{2}$",
      out: "(log𝑛)/2 " },
    { in: "$\\frac{a}{\\sin x}$",
      out: "𝑎/(sin𝑥) " },
    { in: "$\\frac{a}{2b}$",
      out: "𝑎/(2𝑏) " },
    // bare, the sign would be read as a subtraction from what precedes
    { in: "$\\frac{-a}{b}$",
      out: "(−𝑎)/𝑏 " },
    { in: "$\\frac{a}{-b}$",
      out: "𝑎/(−𝑏) " },
    { in: "$\\frac{-a-b}{c}$",
      out: "(−𝑎 − 𝑏)/𝑐 " },
    // a symbol keeps what rides on it: these are one each side
    { in: "$\\frac{a_i}{b^2}$",
      out: "𝑎ᵢ/𝑏² " },
    { in: "$\\frac{f'}{g}$",
      out: "𝑓′/𝑔 " },
    { in: "$\\frac{\\hat{a}}{b}$",
      out: "𝑎̂/𝑏 " },
    { in: "$\\frac{a\\times b}{c}$",
      out: "(𝑎 × 𝑏)/𝑐 " },
    // a fraction inside a fraction is one bracket per level
    { in: "$\\frac{\\frac{a}{b}}{c}$",
      out: "(𝑎/𝑏)/𝑐 " },
    { in: "$\\frac{a}{\\frac{b}{c}}$",
      out: "𝑎/(𝑏/𝑐) " },
    { in: "$\\frac*{a+b}{c}$",
      out: "(𝑎 + 𝑏)/𝑐 " },
    // what this gives up: read strictly it is still '(a/b)c'
    { in: "$\\frac{a}{b}c$",
      out: "𝑎/𝑏𝑐 " },
    // set one over the other, where nothing has to be bracketed
    { in: "$\\frac{1}{2}$",
      out: "¹∕₂ " },
    { in: "$\\frac{1+2}{3}$",
      out: "¹⁺²∕₃ " },
    { in: "$\\frac{1}{n+1}$",
      out: "¹∕ₙ₊₁ " },
    // a space somebody asked for pulls the parts apart, so it is shut in as well
    { in: "$\\frac{a\\:b}{c}$",
      out: "(𝑎 𝑏)/𝑐 " },
    { in: "$\\frac{a\\;b}{c}$",
      out: "(𝑎  𝑏)/𝑐 " },
    { in: "$\\frac{a\\quad b}{c}$",
      out: "(𝑎   𝑏)/𝑐 " },
    { in: "$\\frac{a}{b\\:c}$",
      out: "𝑎/(𝑏 𝑐) " },
    // --- spaces around a line break MatTalX wrote ---
    // a break takes the ordinary spaces on both sides of it with it
    { in: "a \\\\ b",
      out: "a\u000Ab " },
    { in: "a \\\\   b",
      out: "a\u000Ab " },
    { in: "a\\\\b",
      out: "a\u000Ab " },
    // but not the ones somebody asked for
    { in: "a \\\\ \\hspace{2} b",
      out: "a\u000A  b " },
    // a thin space is one of those, although it is written as itself
    { in: "a \\\\ \\, b",
      out: "a\u000A b " },
    { in: "a \\vskip{2} b",
      out: "a\u000A\u000Ab " },
    { in: "a \\newline b",
      out: "a\u000Ab " },
    // '\\]' ends a line, so the sentence after it starts at the margin
    { in: "This is an integral \\[\\int f(x)dx.\\] It converges.",
      out: "This is an integral\u000A∫𝑓(𝑥)𝑑𝑥.\u000AIt converges. " },
    { in: "This is an integral \\[\\int f(x)dx.\\] \\hspace{2} It converges.",
      out: "This is an integral\u000A∫𝑓(𝑥)𝑑𝑥.\u000A  It converges. " },
    { in: "$a \\\\ \\hspace{2} b$",
      out: "𝑎\u000A  𝑏 " },
    { in: "$a \\\\ \\: b$",
      out: "𝑎\u000A 𝑏 " },
    { in: "$a \\\\ b$",
      out: "𝑎\u000A𝑏 " },
    // the rows of a matrix line up, rather than every one after the first being indented
    { in: "$\\id2$",
      out: "⎡ 1 0 ⎤\u000A⎣ 0 1 ⎦ ",
      settings: {adjustSpaces: false} },
    // --- line breaks the user typed, and the 'Adjust formatting' setting ---
    // a newline the user typed is their own line break, and stays one
    { in: "a\u000Ab",
      out: "a\u000Ab " },
    // the ordinary spaces beside it still go, the same as for '\\\\'
    { in: "a \u000A b",
      out: "a\u000Ab " },
    // a space asked for stays, wherever in the run it sits
    { in: "a\\hspace{2}\u000Ab",
      out: "a  \u000Ab " },
    { in: "a\u000A\u000Ab",
      out: "a\u000A\u000Ab " },
    { in: "a\u000A\u000A\u000A\u000Ab",
      out: "a\u000A\u000A\u000A\u000Ab " },
    { in: "a\\\\\u000Ab",
      out: "a\u000A\u000Ab " },
    { in: "$a + b +\u000A c$",
      out: "𝑎 + 𝑏 +\u000A𝑐 " },
    // which means an indent is a space beside a break, and goes too
    { in: "Theorem:\u000A    If $x>0$ then",
      out: "Theorem:\u000AIf 𝑥 > 0 then " },
    { in: "Dear Mister,\u000A\u000AHere's an integral \\[\\int f(x)dx.\\] It converges.\u000A\u000ABest,\u000AMe",
      out: "Dear Mister,\u000A\u000AHere's an integral\u000A∫𝑓(𝑥)𝑑𝑥.\u000AIt converges.\u000A\u000ABest,\u000AMe " },
    // with 'Adjust formatting' on a lone newline is read as LaTeX reads it,
    { in: "a\u000Ab",
      out: "a b ",
      settings: {adjustFormatting: true} },
    // as a space holding the two lines apart, however much room was left
    { in: "a \u000A b",
      out: "a b ",
      settings: {adjustFormatting: true} },
    // and as nothing at all when a space is already there
    { in: "a\\hspace{2}\u000Ab",
      out: "a  b ",
      settings: {adjustFormatting: true} },
    // two make a blank line, and so does any longer run of them
    { in: "a\u000A\u000Ab",
      out: "a\u000A\u000Ab ",
      settings: {adjustFormatting: true} },
    { in: "a\u000A\u000A\u000A\u000Ab",
      out: "a\u000A\u000Ab ",
      settings: {adjustFormatting: true} },
    // a break MatTalX was asked for still breaks, whatever the setting
    { in: "a\\\\\u000Ab",
      out: "a\u000Ab ",
      settings: {adjustFormatting: true} },
    { in: "$a + b +\u000A c$",
      out: "𝑎 + 𝑏 + 𝑐 ",
      settings: {adjustFormatting: true} },
    { in: "Theorem:\u000A    If $x>0$ then",
      out: "Theorem: If 𝑥 > 0 then ",
      settings: {adjustFormatting: true} },
    { in: "Dear Mister,\u000A\u000AHere's an integral \\[\\int f(x)dx.\\] It converges.\u000A\u000ABest,\u000AMe",
      out: "Dear Mister,\u000A\u000AHere's an integral\u000A∫𝑓(𝑥)𝑑𝑥.\u000AIt converges.\u000A\u000ABest, Me ",
      settings: {adjustFormatting: true} },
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
      out: "\u000A𝑥²\u000A" },                  // '\\[' still skips a line, '\\(' doesn't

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


    // --- the symbols and names LaTeX has, added beside the ones MatTalX already had ---
    // the large operators LaTeX writes with a 'big' name
    { in: "$\\bigcup_{i=1}^{n} A_i$",
      out: "\u22C3\u1D62\u208C\u2081\u207F\u{1D434}\u1D62 " },
    { in: "$\\bigcap A$",
      out: "\u22C2\u{1D434} " },
    { in: "$\\bigsqcup A$",
      out: "\u2A06\u{1D434} " },
    // an operator's name, upright, the way '\sin' and '\log' already were
    { in: "$\\exp(x)$",
      out: "exp(\u{1D465}) " },
    { in: "$\\limsup a_n$",
      out: "lim sup\u{1D44E}\u2099 " },
    // two of them in a row are written the way two words already were
    { in: "$\\dim \\ker T$",
      out: "dimker\u{1D447} " },
    // the AMS relations are spaced out like the orders already there
    { in: "$a \\leqq b$",
      out: "\u{1D44E} \u2266 \u{1D44F} " },
    { in: "$a \\subsetneq b$",
      out: "\u{1D44E} \u228A \u{1D44F} " },
    { in: "$a \\lessdot b$",
      out: "\u{1D44E} \u22D6 \u{1D44F} " },
    // a binary operation is not, like '\oplus' and the rest
    { in: "$a \\dotplus b$",
      out: "\u{1D44E}\u2214\u{1D44F} " },
    // '\mapsto' is the short arrow, and the long one it used to give is named
    { in: "$x \\mapsto y$",
      out: "\u{1D465} \u21A6 \u{1D466} " },
    { in: "$x \\longmapsto y$",
      out: "\u{1D465} \u27FC \u{1D466} " },
    // same for '\amalg' and '\coprod', and for '\bowtie' and '\Join'
    { in: "$a \\amalg b$",
      out: "\u{1D44E}\u2A3F\u{1D44F} " },
    { in: "$\\coprod A$",
      out: "\u2210\u{1D434} " },
    { in: "$a \\bowtie b$",
      out: "\u{1D44E}\u22C8\u{1D44F} " },
    { in: "$a \\Join b$",
      out: "\u{1D44E}\u2A1D\u{1D44F} " },
    // the double bar, which had no command at all
    { in: "$\\|x\\|$",
      out: "\u2016\u{1D465}\u2016 " },
    { in: "$\\Vert x \\Vert$",
      out: "\u2016\u{1D465}\u2016 " },
    // shapes, and the symbols LaTeX counts as ordinary ones
    { in: "$\\triangle ABC$",
      out: "\u25B3\u{1D434}\u{1D435}\u{1D436} " },
    { in: "$\\checkmark$",
      out: "\u2713 " },
    { in: "$\\Re z + \\Im z$",
      out: "\u211C\u{1D467} + \u2111\u{1D467} " },
    // the dotless pair follows the font, like a letter
    { in: "$\\imath + \\jmath$",
      out: "\u{1D6A4} + \u{1D6A5} " },
    // a third derivative, a wide accent and an arrow written leftwards
    { in: "$\\dddot{x}$",
      out: "\u{1D465}\u20DB " },
    { in: "$\\widehat{x}$",
      out: "\u{1D465}\u0302 " },
    { in: "$\\overleftarrow{x}$",
      out: "\u{1D465}\u20D6 " },
    // LaTeX's own name for a symbol MatTalX already wrote
    { in: "$a \\le b \\ne c$",
      out: "\u{1D44E} \u2264 \u{1D44F} \u2260 \u{1D450} " },
    // Unicode has no combining brace, so this one is a symbol of its own
    { in: "$\\overbrace{x}$",
      out: "\u23DE\u{1D465} " },
    { in: "$\\ulcorner A \\urcorner$",
      out: "\u231C\u{1D434}\u231D " },
    // The font the dotless pair follows is the one the setting asks for
    { in: "$\\imath$",
      out: "\u0131 ",
      settings: {mathFont: false} },


    // --- the capital Greek letters, and the '\var' family that is always the math font ---
    // With the math font on, every capital is the italic one, the way most already were
    { in: "$\\Theta$",
      out: "\u{1D6E9} " },
    { in: "$\\Delta \\Xi \\Phi$",
      out: "\u{1D6E5}\u{1D6EF}\u{1D6F7} " },
    // '\Omega' used to give U+2126, the Ohm sign, which looks the same and is not the letter
    { in: "$\\Omega$",
      out: "\u{1D6FA} " },
    // With it off, every capital is the plain upright one
    { in: "$\\Theta$",
      out: "\u0398 ",
      settings: {mathFont: false} },
    { in: "$\\Omega$",
      out: "\u03A9 ",
      settings: {mathFont: false} },
    // '\var' is the italic one whatever the setting says, which is what it is for:
    // the math font off, and a letter or two with it on anyway
    { in: "$\\varTheta \\varOmega$",
      out: "\u{1D6E9}\u{1D6FA} ",
      settings: {mathFont: false} },
    { in: "$\\varGamma \\varDelta \\varLambda \\varXi \\varPi \\varSigma \\varUpsilon \\varPhi \\varPsi$",
      out: "\u{1D6E4}\u{1D6E5}\u{1D6EC}\u{1D6EF}\u{1D6F1}\u{1D6F4}\u{1D6F6}\u{1D6F7}\u{1D6F9} " },
    // A capital is still a letter: a bold one, a superscript one, and one a '+' is spaced from
    { in: "$\\mathbf{\\Theta}$",
      out: "\u{1D723} " },
    { in: "$x^{\\Delta}$",
      out: "\u{1D465}\u141E " },
    { in: "$\\Theta + 1$",
      out: "\u{1D6E9} + 1 " },

    // Every capital has a '\var' twin, not only the eleven LaTeX gives a name to
    { in: "$\\varAlpha \\varChi \\varRho$",
      out: "\u{1D6E2}\u{1D6F8}\u{1D6F2} ",
      settings: {mathFont: false} },
    // Bolding a capital gives the same kind of bold for all twenty-four of them
    { in: "$\\mathbf{\\Alpha} \\mathbf{\\Delta}$",
      out: "\u{1D756}\u{1D759} ",
      settings: {mathFont: false} },
    // A bolded letter is still a letter, so a '+' beside it is still spaced out
    { in: "$\\mathbf{\\Theta} + 1$",
      out: "\u{1D723} + 1 " },
    { in: "$\\mathbf{\\sigma} + 1$",
      out: "\u{1D748} + 1 " },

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
