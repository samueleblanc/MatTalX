<picture>
  <source media="(prefers-color-scheme: dark)" srcset="common/images/mattalx_logo_nobg_dark.png">
  <source media="(prefers-color-scheme: light)" srcset="common/images/mattalx_logo_nobg_light.png">
  <img alt="MatTalX logo" src="common/images/mattalx_logo.png">
</picture>

Type LaTeX where you are already typing. Press Alt+Shift+W. Get Unicode maths.

MatTalX turns LaTeX commands into real Unicode characters, inside the text box you are writing in — an email, a message, a post, a comment. No popup needed on a computer, and no symbol to hunt down on another website.

- `$\alpha$` → 𝛼
- `$x_n \to 0$` → 𝑥ₙ → 0
- `$\mathbb{R}^n$` → ℝⁿ
- `$A \subseteq B$` → 𝐴 ⊆ 𝐵

<a href="https://www.youtube.com/watch?v=sXvDGGqm3hY" target="_blank">Watch the video</a> to see it work.

Because the answer is ordinary text, it goes wherever text goes. It can be selected, copied, quoted and forwarded. It is not a picture of an equation.

**Writing with MatTalX**

Press Alt+Shift+W in any text field and what you have written is converted where it sits. Select part of it first and only that part is converted.

Cannot remember a command? Write a piece of it and press Alt+Shift+C. Typing `\arrow` brings up all 70 arrows MatTalX knows, each shown beside the character it gives — `\rightarrow`: →, `\hookrightarrow`: ↪, `\Longrightarrow`: ⟹. Arrow keys to move, Enter to take one. It works in the page and in the popup, the same way in both.

An ordinary sentence stays an ordinary sentence: the maths goes between `$ ... $`, `\( ... \)` or `\[ ... \]`. Prefer to convert everything? Turn on Math mode.

If a shortcut does nothing, your browser may not have assigned it, which can happen when another extension uses the same keys. MatTalX's Settings show which ones are set, and "Change these in the browser" takes you to where you can set them.


**Make it yours**

Define your own commands in Settings, with arguments if you need them, as in LaTeX:

- `\newcommand{\RR}{\mathbb{R}}` makes `$\RR^n$` → ℝⁿ
- `\newcommand{\norm}[1]{\|#1\|}` makes `$\norm{x}$` → ‖𝑥‖
- `\newcommand{\inner}[2]{\langle #1, #2 \rangle}` makes `$\inner{u}{v}$` → ⟨𝑢,𝑣⟩

A command can take up to 9 arguments, and the first can have a default value. `\renewcommand`, `\DeclareMathOperator` and `\DeclareUnicodeCharacter` work too. Commands you define are suggested next to the ones MatTalX ships with.


**What you get**

- More than 900 commands, the LaTeX ones you already know
- Suggestions as you type, in the page or in the popup
- Your own commands, with arguments, and your own operators
- Greek, blackboard bold, script, fraktur, bold, sans serif, superscripts, subscripts, arrows, accents, matrices, and many math symbols
- Free and open source under the MIT licence

**Where it works**

In ordinary text boxes — Gmail, Outlook, Stack Exchange, GitHub, comment forms — the text is converted where you typed it.

Some editors keep their own copy of what you write and refuse to be written into by anything but themselves. X, Discord, Messenger, Slack and Reddit are the common ones. There MatTalX pastes the converted text for you. If the editor refuses it, the text is on your clipboard, and Ctrl+V finishes the job.

Text boxes inside frames work too, such as the editors on many course sites. In Chrome and Edge, a frame that belongs to another site can't be reached: MatTalX tells you so, and you can convert in its popup (Alt+Shift+M) instead.

On Firefox for Android there are no keyboard shortcuts: write in the MatTalX popup, tap Convert, then tap Copy text.


**Privacy**

MatTalX reads the page you are writing in only after you press one of its shortcuts, and only in the tab you are looking at. The conversion happens on your own computer or phone. Nothing is uploaded, nothing is collected, there is no account and there are no analytics.


## Use MatTalX
Versions:
* <a href="https://chromewebstore.google.com/detail/mattalx-latex-to-unicode/jllceliamggkpffccbefpefgmcigaglb" target="_blank">Chrome</a>
* <a href="https://microsoftedge.microsoft.com/addons/detail/mattalx-latex-to-unicod/kpkhggbecnllinjfjmcfegalombhkdmc" target="_blank">Edge</a>
* <a href="https://addons.mozilla.org/firefox/addon/mattalx-latex-unicode-math/" target="_blank">Firefox</a>
* <a href="https://mattalx.org/web-version/">Web version</a>

## Documentation

Full documentation available <a href="https://mattalx.org/docs/" target="_blank">here</a>.

## Contributing
Thank you for considering to help out! Pull requests and issues are welcomed!

How the code is organized, built and tested is in [CONTRIBUTING.md](CONTRIBUTING.md).

## License
MIT
