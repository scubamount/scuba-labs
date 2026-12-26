# Flame Carbon

The design that Scuba Labs and its projects share. Version 1.1.0.

The values are in [`tokens.json`](tokens.json) and [`tokens.css`](tokens.css). Shared element styles are in [`base.css`](base.css). The marks are in [`manifest.json`](manifest.json), and the flags in [`flags.json`](flags.json). This page says how to use them.

[`index.html`](index.html) shows every part live: run `python3 -m http.server` in the root of the repository and open <http://localhost:8000/design-system/>.

## Colour

| Role | Value | Use it for |
|---|---|---|
| Canvas | `#080B0D` | Everything that is empty: page, sections, gutters, grid gaps, footer |
| Surface | `#22282D` | A real panel or a data panel |
| Tile | `#282D32` | A card or an inset part |
| Text | `#FFFFFF` | Type and white marks |
| Secondary | `#CAD0D3` | Supporting prose and metadata |
| Flame | `#FF7839` | The second line of a headline, the selected state, the main action, one feature block |
| On Flame | `#080B0D` | Type and icons on Flame |
| Divider | `#8E9194` | The line around a card or a control. A fill only for yellow in a flag |
| Rule | `#525456` | A long line on the canvas, between sections or rows |
| Carbon | `#3A4147` | A print behind words, and blue in a flag |

- The canvas is one continuous ground. A lighter tone always belongs to a component.
- Flame covers the smaller part of a page. Point at one thing at a time. Two screens may be full of it: one feature block, and the last screen.
- Contrast: white on canvas 19.7:1, Flame on canvas 7.5:1, white on surface 14.9:1, Flame on surface 5.7:1, white on carbon 10.4:1. Flame on carbon is 3.9:1, so only for large type. Keep running text at 4.5:1 or more.
- Flat fills only. No gradients, no blur, no drop shadows, no round corners. The glow is made of dots.

## Type

- **Host Grotesk** for display and prose: 750 for display and titles, 650 for the one line beside them, 400 for body, 600 for actions.
- **Martian Mono** 500 for short technical labels, commands, sizes and times. Not for running text.
- Display headlines are uppercase, left aligned, and often have two beats: white, then Flame.
- Display tracking is -.045em. Two letters must not touch. Where a pair still touches (L A, E A, R A), put `.sc-open` on the first letter.
- Body text is 16 or 17 px on 1.4 to 1.55, at most 70 characters a line. Nothing important is smaller than 14 px. Technical labels are 13 px, and names under a crew of twelve or more may go down to 12 px.
- Use tabular figures where people compare numbers.
- A large word that has to fit a column gets a limit in `cqw`, with `container-type: inline-size` on the column. The still version of a scene, the one for less motion, stays in the 1440 px column while `vw` keeps growing. Look at it in windows of 1920, 2560 and 3840 px too.

## Layout

- Base 4 px. Steps: 4, 8, 12, 16, 24, 32, 48, 64, 80, 112.
- Content is 1440 px wide at most, with a side gutter of `clamp(22px, 5.5vw, 86px)`. The header, the first screen, the last screen and a scene that holds use the full width.
- Cards have square corners, a 1 px line and 12 px of canvas between them.
- Everything that you can press is 44 px high or more. A list of names for the mouse may go down to 32 px, and for fingers it is 44 px again. The focus ring is 3 px of Flame on the canvas, and ink on Flame.

## Marks

- Each project has one glyph on a 32-unit grid: 2.5 stroke, square caps, sharp joins.
- The family badge is an angular mask. The prompt on the left never changes. The symbol on the right is the project's glyph.
- Print the glyph of Scuba OS from `print` in the manifest: its small prompt stays open in cells.
- Use the badge from 40 px wide, the glyph from 24 px, and the tile or favicon below that.
- `badge-dark` and `lockup-dark` go on dark grounds. `badge-light` and `lockup-light` go on light ones and on Flame.
- Do not rotate, outline or recolour a badge. Leave a quarter of its height free around it.
- Control icons use a 24-unit grid, a 2 stroke and the colour of the text around them.

## Shapes: signal flags

Ships and dive boats spell words with flags, one for each letter: checks, crosses, diagonals, squares in squares. The flag for A also means "diver down". This alphabet is our pattern, so a pattern always spells something.

| Form | How it looks | Where |
|---|---|---|
| Hoist | Upright, read from the top. White, ink, carbon and the band itself | The right edge of a first screen, a header or a card picture |
| Tape | A row with no gaps inside a word, in all five tones | The top right corner of a card, a footer |
| Line | A wide row with the letter under each flag | Once on a page, so that a reader can learn the code |

- Each flag is a square on an 8-unit grid, with square edges. Do not turn it, stretch it or give it a line around it.
- White stays white, red is Flame, blue is carbon `#3A4147`, yellow is grey `#8E9194`, black is the canvas. On the Flame band red prints ink, yellow prints white and black is the band. The disc of I stays ink.
- A name of more than ten letters hangs as two hoists side by side.
- Spell a name: the family or the project. Do not make a pattern of random letters.
- The letters are in [`flags.json`](flags.json). [`flags/`](flags) has each one as an SVG file, and [`tapes/`](tapes) has each project's name, or what `flags` in the manifest says: DLSS for DLSS Version Toolkit.

## The print

Pictures do most of the work, and words step back. A picture is a print in white, ink and Flame: one sample for each cell, a cell of 2 or 3 px, `image-rendering: pixelated`. No blur and no other colour. Behind words it is carbon. A cell is always a whole number of screen pixels: `cells()` in [`diver.js`](diver.js) sizes a canvas that way.

| Part | What it is | File |
|---|---|---|
| The diver | A figure in the family mask. The prompt is one eye and the project's glyph is the other | [`diver.js`](diver.js) |
| The crew | The six projects of `crew` in [`manifest.json`](manifest.json), one diver each, in one row, or in two on a phone. A page with more of them says with `--n` how many stand in a row. Their hoses cross, so they stand as a chain. Ink masks on Flame, and every head follows the pointer. Each diver is a link | [`crew.js`](crew.js) and [`crew.css`](crew.css) |
| The block | A project's glyph as a solid object: Flame faces, sides in white and ink | [`solid.js`](solid.js) |
| Morse | Rows of bars beside the diver: 1 for a dot, 3 for a dash, 1 between bars, 3 between letters, 7 between words. No row ends inside a letter. They say the project's line | built by `scripts/build-site.mjs`, read back by `check-site.mjs` |

- Words never get an outline, a shadow or a plate. Where words lie on a picture, that part prints in carbon `#3A4147` instead of white and Flame, and only as far as the words reach: `hush`.
- Words can cover the chest. They do not cover an eye.
- One picture in a frame: one diver, one crew or one block.
- A pattern says something: a name in flags, a sentence in Morse, a symbol as a block.
- The diver looks at the pointer or at the part that matters. When the project changes, the rows slip once, for 280 ms. In a scene the scroll plays the change: the eye falls apart into its cells and comes together as the next symbol.
- With less motion everything stands still and keeps its shape. Without WebGL or scripts there is a still print: `crew.png`, `crew-dark.png`, and one for a first screen.

## The drip

Things run. Upright lines come off the lower edge of a mask, a letter, a symbol or a screen, and the scroll pulls them.

| It runs from | With | Where |
|---|---|---|
| The diver: the mask and the body | [`diver.js`](diver.js): `melt`, `bleed`, `reach`, `fall` | A first screen |
| The letters of a headline | [`drip.js`](drip.js): `letters()` | The last screen |
| A project's block | [`solid.js`](solid.js): `melt`, `tail` | Cards |
| Any other picture: a sun, a live screen | [`drip.js`](drip.js), with `tone` for a picture that has its own colours | A scene that falls apart |

- **At rest people can read.** The lines may hang over a large name, but each letter stays clear by half or more. They end above small text and above everything that people press.
- **The scroll pulls.** The lines get longer, run over the large words, then let go and leave the words clean. Or they gather into the object.
- **A line keeps the colour of what it comes from:** Flame from a mask, ink from letters on Flame, white and ink from a screen.
- **From letters, a line starts at a foot, not at an arm.** The letters stay whole and people can still read them.
- A line is two, six or ten cells wide, with air beside it. Some hang far, most hang short. No drops, no splashes, no curves.
- Only one thing drips on a screen, and it can fall into a Flame block below.
- It is a picture: hidden from screen readers, and the pointer goes through it.

## The marker

One orange marker lies on the words that matter: `<mark class="sc-mark">`, from [`scene.css`](scene.css). It looks like selected text, and the scroll can run it over the words.

- One marker in a sentence, two to five words or a number. In a list, one in each row.
- What has a marker is the message. Everything around it is quieter: text in Muted, code in Divider.
- When a scene has a marker that moves, the ones that stood before it go out.
- `overflow: hidden` around a marker stops `.sc-inked`. `overflow: clip` does not.

## Scenes

A significant part of a page holds: it stands still while the page goes on, and the scroll plays it, forward and backward. [`scene.js`](scene.js) does it with a sticky box, so the scroll stays the browser's own.

- **It rests on its result.** The movement is over after about 60 to 70 percent of the way, and the rest of the way shows the result.
- **Then it rests once more.** Before the next part covers it, everything stands there for two fifths of a window. What comes last in a scene, or stands lowest, needs this time most.
- **It finishes its sentence.** When the scroll rests between two results, the scene plays on to the next one. The page does not move, so nobody looks at half an animation.
- **It waits for a reader.** A place in `stops` can be a stretch, `[from, to]`. Nothing plays on there, so nobody loses a text while reading it.
- **It is long enough for people who scroll fast.** A scene holds for one and a half to three windows, a scene with several stories for one window each. At a steady 2,000 pixels a second its result still stands there for a quarter of a second. So `pace` is shorter than the time that the hold takes at that speed.
- **It catches up.** After a fling it plays the steps in order, in a second or two, and never jumps over them.
- **No empty way between two scenes.** The next part comes up over the scene that still stands there. For that, the box is one window taller, and its margin at the end is negative by one window.
- **Its headline stays.** What a scene is about is in the window for as long as it holds, so nobody has to remember it.
- **A scene that is taller than the window** gets smaller type and less air. `--fit` on its box says how small, from 1 down to .6, and the style sheet of the site multiplies its sizes with it. What is still too tall stands with its lower end in the window. What has `data-leaves` then goes out of the window as a whole, so no line stands there cut in half.
- Each scene says in plain words what happens. Code and numbers are the proof beside it.
- **What has the keyboard focus is in sight.** When somebody goes through the page with the keyboard, the page goes to where the scene rests, so the next part never covers a control.
- **A turned phone keeps its place.** Another size of the window gives the page another length. `stay(parts)` in the same file brings the reader back to the same place of the same part.
- With less motion, without scripts, on paper and in a low window everything stands there at its end.
- A link into a scene shows its result: after the jump the scene plays on by itself.
- A scene right before a last part with `.sc-stop` needs `+ var(--sc-stop, 0px)` in its height, and the same in its margin.
- The box of a scene gets no `z-index` of its own. The next part has to lie over it, also in a window that gets higher when the bar of a phone goes away.

## The glow

The upper edge of a part that comes up over the page glows: dots of Flame, close together at the edge and thin above it. It is an ordered print like all others, with no blur and no gradient of colours. `glow(part)` in [`scene.js`](scene.js) draws it.

- It belongs to the edge between two parts, and it is gone when the part has arrived.
- It may lie over a scene that has rested and is on its way out. It never lies over text that somebody still reads: a part that scrolls away gets as much room at its end as the glow is high.
- It reaches one pixel into its part, and the last screen ends on dark pixels. While the page brakes, its edges stop between two pixels, and a line would show there.
- A Flame block needs no line at its edge when it has a glow. Its lower edge can run down as drips.

## The ends of a page

A long page comes to rest softly. Over the last half of a window, and over a third of one at the top, the same scroll moves it less and less, until it stands still. Two classes in [`crew.css`](crew.css) do it: `.sc-start` on every block that the first stretch shows, and `.sc-stop` on every block that the last one shows.

- Only the picture is held back. The wheel, the keys and the scrollbar work as always.
- A first screen that is pinned while it plays needs no `.sc-start`.
- With less motion, on paper and in older browsers the page simply ends.
- A script that notes places on the page takes the `translate` of these blocks off again.
- A link to a block that is held back lands short. Link to a block outside, or let a script count the `translate` in.

## The last screen

Each site ends in the same way: Flame, the name of the project in ink capitals over the full width, lines from the feet of its letters, and the crew that stands under them. The diver of this project is marked. The parts are `.sc-end`, `.sc-name` and `.sc-crew` in [`crew.css`](crew.css), and [`crew.js`](crew.js) draws them.

A page that ends at night uses the dark form, `.sc-end.dark` with `.sc-crew.dark`: the canvas, the name in Flame, and masks that light up.

## Motion

| | Time | Movement |
|---|---|---|
| Hover, press | 140 ms | Colour |
| Panel change | 280 ms | Wipe or slide |
| Entrance | 620 ms | 18 to 28 px up, from transparent, once |

- Ease with `cubic-bezier(.2, .75, .3, 1)`.
- Motion explains structure or state. Scroll scenes follow the scroll and never take it over.
- With reduced motion, show the end state.
- People can pause anything that keeps moving.

## Pictures and film

- README headers are 1280 by 320, saved at twice that size. Social cards are 1280 by 640. Both have the project's two lines, its diver and its hoist. They are in [`templates/`](templates), and `scripts/render-art.mjs` prints them.
- The pages of the organization on GitHub and Hugging Face open with a moving header, 1280 by 480: the mission, one ending after another, each with the symbol of the tool that came from it. It plays four times and rests on the name. `scripts/render-mission.mjs` prints [`mission.gif`](templates/scuba-labs/mission.gif), and `mission.png` for everybody who wants no motion.
- Drawings are simple lines with clear labels. Do not draw a product screen that does not exist.
- Films start on the canvas: white first, Flame second, flat cuts, readouts in Martian Mono. Keep type 96 px from the sides and 72 px from the top and bottom at 1920 by 1080.
- Show a demonstration only from a real recording. Every number has a source.
