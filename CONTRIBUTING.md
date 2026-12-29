# Contributing to MatTalX

Thank you for considering to help out!

## Ways to contribute

- Add symbols
- Improve the error messages
- Improve the documentation
- Cleaning up the code (including HTML and CSS) or simply adding comments that help with code readability is always appreciated!
- Create a Safari extension from the Chrome extension (see <a href="https://developer.apple.com/documentation/safariservices/safari_web_extensions/converting_a_web_extension_for_safari" target="_blank">link</a>.)
- Add a nice text editor for the input box. Like all LaTeX text editors, the color of symbols like '$' should be different than plain text, the color of \commands also, etc
- Adding new environments like *proof*, *theorem*, etc. with their corresponding style and font
- Add an option to write big fractions, square roots, integrals, etc. over several lines. It needs a monospace font to line up, so it should be off by default
- Once that exists, add simple commutative diagrams, like a small *tikzcd*: a grid with labeled horizontal and vertical arrows

## Important info

- Please add comments to your code!
- If you are unsure about a contribution, you can open a discussion or create an issue

## Code structure

`common/core.js` holds the dictionaries and the parser, and never touches the DOM, so node can run it
directly and the tests don't need a browser. `common/settings.js` reads and writes the user's settings and
knows nothing about the DOM either. `common/popup.js` is the interface: it asks settings.js what the user
chose and core.js for a conversion, with `convert(text, conversionSettings(settings))`.

`common/inline.js` converts what the user wrote straight in a page, when the shortcut is pressed.
The functions it sends to the page can only use what is written inside them, since they are sent
as text, which is why they don't call helpers. `common/frames.js` runs first: it finds the text box
the user is writing in, inside frames and shadow roots too.

`common/completion.js` decides which commands to suggest, and doesn't touch the DOM either. The popup
draws that list itself, and `common/inline-completion.js` draws it in a page.

`common/messages.js` holds the welcome message and shows the update message. The text of the update
message comes from `common/release-notes.js`, which has one entry per version.

`chrome/popup-specific.js`, `firefox/popup-specific.js` and the two `background.js` hold only what
the browsers name differently.

## Building

```
bash build.sh chrome     # makes chrome_extension/ and chrome_extension.zip
bash build.sh firefox    # makes firefox_add_on/ and firefox_add_on.zip
```

If the directory is already there, the script stops. Add `autorm` to replace it, for example
`bash build.sh chrome autorm`.

The script copies `common`, then the browser's own folder over it, and adds `messages.js` and
`popup-specific.js` to the end of `popup.js`. Edit the files in `common`, `chrome` and `firefox`, never
the built ones. It needs `zip` and GNU `cp`, so the `cp` that comes with macOS won't do.

To try the result, load the built directory from one of these pages:
* chrome://extensions/ (turn on "Developer mode", then "Load unpacked")
* about:debugging#/runtime/this-firefox ("Load Temporary Add-on", then pick `manifest.json`)

## Testing

```
npm test          # everything but the snapshot; the conversion cases are in test/cases.js
npm run test:all  # same, plus every command MatTalX knows against test/snapshot.json
npm run bench     # how fast a sentence is converted
```

The snapshot converts every command under a few settings combinations, so a change to the parser, the
dictionaries or the spacing shows up as a diff. If the change was on purpose, run `npm run snapshot`
and read the diff before committing it.

These tests run on every pull request and every push to `master`, where both versions are also built and
the add-on is checked with `web-ext lint` (see `.github/workflows/test.yml`).

`test/frames-manual.html` is a page to try the shortcuts by hand in frames and shadow roots, which the
other tests can't fully cover. The top of the file says how to open it.

It is also possible to run a test on Firefox (computer version) with  
``` 
bash build.sh firefox
cd firefox_add_on
web-ext run
```
or on Firefox (android version) with
``` 
bash build.sh firefox
cd firefox_add_on
web-ext run --target=firefox-android
``` 
with your cellphone connected to your computer

### Download web-ext

`npm install --global web-ext`


More info <a href="https://extensionworkshop.com/documentation/develop/getting-started-with-web-ext/" target="_blank">here</a>.

## Releasing a version

1. Set the same version in `chrome/manifest.json`, `firefox/manifest.json` and `package.json`.
2. Add an entry for it at the top of `common/release-notes.js`, even for a small fix. Users see it after updating.
3. Run `npm run test:all`. It fails if the versions differ or if the entry is missing.
4. Build both versions with `autorm`, and try them in the browser.

## The web version

<a href="https://mattalx.org/web-version/" target="_blank">The web version</a> lives in the
<a href="https://github.com/samueleblanc/MatTalX_website" target="_blank">website repository</a> and runs the very same `core.js` and `completion.js`. When a change to either one reaches `master`, a pull
request opens there on its own (see `.github/workflows/sync-website.yml`), so `js/core.js` and
`js/completion.js` on the website should never be edited by hand.
Its interface, `js/web-version.js`, is the website's own and is not synced.
