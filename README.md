<a href="https://scubalabs.pages.dev/"><img src="design-system/templates/scuba-labs/github-header.png" width="1280" alt="Scuba Labs"></a>

# Scuba Labs

Scuba Labs is an independent research lab working on AI and software security. We train models, study how they make decisions and analyze software vulnerabilities.

[**Visit the lab**](https://scubalabs.pages.dev/) · [Models on Hugging Face](https://huggingface.co/SCUBALABS) · [Questions, corrections and collaborations](https://scubalabs.pages.dev/#contact)

## When should a model ask for help?

We asked LFM3 1.7B to check 200 claims against their sources. On its own, the model answered all 200 and got 62 wrong. With Scuba Decide, it returned 136 answers, 8 of them wrong, and flagged 64 claims for review. We did not measure how people would resolve those cases.

Run `python3 site/recount.py` in this repository. It checks the [saved answers](site/decide.json) and counts right, wrong and referred decisions for both models. This is a recount, not a fresh inference run. It needs no network, packages or model weights.

[Read the note](https://scubalabs.pages.dev/research/answer-or-review/) · [Inspect the original method](https://github.com/scubamount/scuba-decide/blob/46e2843dcfacd8e4c41a98c5adc56aca388ecde0/examples/README.md) · [Replay the comparison](https://scubalabs.pages.dev/#scuba-decide)

## Interactive demos

- [Scuba Decision Lab](https://scubalabs.pages.dev/research/decision-lab/): Score individual decisions, then require both answers in each pair to be right.
- [Scuba Vision](https://scubalabs.pages.dev/research/vision/): Follow the blue job as the check and cross swap places.
- [Scuba Hillclimb](https://scubalabs.pages.dev/research/hillclimb/): Compare training and validation errors across three sensor calibration trials.

## What does a coding assistant send to the model?

Claude Code sent a test key to our local server in an attachment and a failed command’s output with Scuba Filter 0.1.1. We fixed both cases in 0.1.2. With the module active, the key stayed out of the requests and transcript in our retest.

[Read security reports](https://scubalabs.pages.dev/security/) · [See the method and results](https://github.com/scubamount/scuba-filter/blob/dffe4507ece5aa6cf20982aab14525e5879b3344/README.md#what-claude-reads) · [Report a security issue](https://scubalabs.pages.dev/publishing/#security-reports)

## Open source projects

The [GitHub organization](https://github.com/scubalabs) introduces the lab. The source repositories are under [scubamount](https://github.com/scubamount). For tools that use a language model, check the project’s supported models and runtimes.

<p>
<a href="https://scubaos.pages.dev/"><img src="design-system/templates/scuba-os/github-header.png" width="412" alt="Scuba OS"></a>
<a href="https://scubamount.github.io/scubadive/"><img src="design-system/templates/scubadive/github-header.png" width="412" alt="Scubadive"></a>
<a href="https://scubamount.github.io/agent-inflight/"><img src="design-system/templates/agent-inflight/github-header.png" width="412" alt="Agent Inflight"></a>
<a href="https://github.com/scubamount/scuba-replay"><img src="design-system/templates/scuba-replay/github-header.png" width="412" alt="Scuba Replay"></a>
<a href="https://github.com/scubamount/scuba-filter"><img src="design-system/templates/scuba-filter/github-header.png" width="412" alt="Scuba Filter"></a>
<a href="https://github.com/scubamount/scuba-research"><img src="design-system/templates/scuba-research/github-header.png" width="412" alt="Scuba Research"></a>
<a href="https://github.com/scubamount/scuba-cite"><img src="design-system/templates/scuba-cite/github-header.png" width="412" alt="Scuba Cite"></a>
<a href="https://github.com/scubamount/model-mesh"><img src="design-system/templates/model-mesh/github-header.png" width="412" alt="Model Mesh"></a>
<a href="https://github.com/scubamount/scuba-talk"><img src="design-system/templates/scuba-talk/github-header.png" width="412" alt="Scuba Talk"></a>
<a href="https://github.com/scubamount/scuba-decide"><img src="design-system/templates/scuba-decide/github-header.png" width="412" alt="Scuba Decide"></a>
<a href="https://github.com/scubamount/scuba-tank"><img src="design-system/templates/scuba-tank/github-header.png" width="412" alt="Scuba Tank"></a>
<a href="https://github.com/scubamount/dlss-version-toolkit"><img src="design-system/templates/dlss-version-toolkit/github-header.png" width="412" alt="DLSS Version Toolkit"></a>
<a href="https://scubamount.github.io/graphics-card/"><img src="design-system/templates/graphics-card/github-header.png" width="412" alt="Graphics Card"></a>
</p>

### AI agents

- **Scuba OS**: Give your agent a Linux computer. Restore its memory and disk from a snapshot. [Site](https://scubaos.pages.dev/)&nbsp;·&nbsp;[Source](https://github.com/scubamount/scuba-os)&nbsp;·&nbsp;[Releases](https://github.com/scubamount/scuba-os/releases)
- **Scubadive**: Lets an AI model see your screen and use your mouse and keyboard. [Site](https://scubamount.github.io/scubadive/)&nbsp;·&nbsp;[Source](https://github.com/scubamount/scubadive)&nbsp;·&nbsp;[Releases](https://github.com/scubamount/scubadive/releases)
- **Agent Inflight**: Keeps unfinished work in one local file, so the next coding session or agent picks up the same task. [Site](https://scubamount.github.io/agent-inflight/)&nbsp;·&nbsp;[Source](https://github.com/scubamount/agent-inflight)&nbsp;·&nbsp;[Releases](https://github.com/scubamount/agent-inflight/releases)
- **Scuba Replay**: An agent’s fix counts only after a second agent replays its failing test. [Source](https://github.com/scubamount/scuba-replay)
- **Scuba Filter**: Masks recognized keys in Claude Code tool results, failed commands and attached text files. [Source](https://github.com/scubamount/scuba-filter)
- **Scuba Research**: Searches six databases and saves sources. Suggests when to stop as results repeat or a limit is reached. [Source](https://github.com/scubamount/scuba-research) · [Retrieval test](https://github.com/scubamount/scuba-research/blob/6c7b7b7e8b356a2ae60246d34b35bcfa9639de3f/bench/RESULT.md)
- **Scuba Cite**: Flags possible mismatches between a report and the sources it cites. [Source](https://github.com/scubamount/scuba-cite) · [Misses and false alarms](https://github.com/scubamount/scuba-cite/blob/78693c77532d3254e4622dabf1cafc77ec5b9e91/bench/RESULT.md)
- **Model Mesh**: Routes requests to hosted models. Use an alias to try another model if the first fails. [Source](https://github.com/scubamount/model-mesh)
- **Scuba Talk**: Gives your agent one fixed voice, spoken on your own Mac. [Source](https://github.com/scubamount/scuba-talk)

### Model decisions

- **Scuba Decide**: Uses labeled examples to choose which model answers to return and which to flag for review. [Source](https://github.com/scubamount/scuba-decide)

### Graphics cards

- **Scuba Tank**: Runs a local model on demand. In auto mode, it unloads the model when it detects a game. [Source](https://github.com/scubamount/scuba-tank)
- **DLSS Version Toolkit**: Updates DLSS files on Windows and lets you set presets for supported driver profiles. [Source](https://github.com/scubamount/dlss-version-toolkit)&nbsp;·&nbsp;[Releases](https://github.com/scubamount/dlss-version-toolkit/releases)
- **Graphics Card**: Take a graphics card apart in your browser and simulate how it heats up. [Open](https://scubamount.github.io/graphics-card/)&nbsp;·&nbsp;[Source](https://github.com/scubamount/graphics-card)

### Our pull requests in other projects

[oMLX (4)](https://github.com/jundot/omlx/pulls?q=is%3Apr+is%3Amerged+author%3Ascubamount)&nbsp;·&nbsp;[Mercury (4)](https://github.com/itsflownium/mercury-hermes-rust-rewrite/pulls?q=is%3Apr+is%3Amerged+author%3Ascubamount)&nbsp;·&nbsp;[Herm (2)](https://github.com/liftaris/herm/pulls?q=is%3Apr+is%3Amerged+author%3Ascubamount)&nbsp;·&nbsp;[CodeBoarding (1)](https://github.com/CodeBoarding/CodeBoarding/pulls?q=is%3Apr+is%3Amerged+author%3Ascubamount)&nbsp;·&nbsp;[GlazeWM (1)](https://github.com/glzr-io/glazewm/pulls?q=is%3Apr+is%3Amerged+author%3Ascubamount)

## What is in this repository

| Folder | Contents |
|---|---|
| [`design-system/`](design-system/guidelines.md) | Flame Carbon, the design all projects share: guidelines, tokens, fonts, marks, signal flags, Morse initials, the diver, the crew, the drip, the blocks, the marker and the scenes, README headers and social cards |
| [`site/`](site) | Research notes, evidence, models, tools, publication policy, privacy and site terms |
| [`scripts/`](scripts) | The build, the checks, the tools that draw the marks and the pictures, and the tool that copies design files into a project |

To see every part of the design live, run `python3 -m http.server` in this folder and open <http://localhost:8000/design-system/>. Try a [Morse initial](http://localhost:8000/design-system/#morse), [adjust the drip](http://localhost:8000/design-system/#drip), [print a model card](http://localhost:8000/design-system/#model-cards) or [save both pictures for a project](http://localhost:8000/design-system/#pictures).

## Build the site

You need Node.js 22 or newer. There is nothing to install.

```bash
node scripts/build-site.mjs
node scripts/check-site.mjs --live
```

To look at the page, serve the folder. It does not work when you open the file itself.

```bash
python3 -m http.server --directory dist
```

The build writes `dist/`. It gives the same bytes each time, and `release.json` lists the SHA-256 of every file. The check builds the site twice. It stops at an unknown file, a project or link on the page that is not listed, a missing target, a key of a few common kinds, or a pair of colour tokens below 4.5:1.

## Release a research note

Follow [How we publish](https://scubalabs.pages.dev/publishing/). Name the question, comparison, source revisions, selection rules, counts and limits. Distinguish a recount from a rerun or an independent replication. Check permission and attribution for each download separately. A note need not release the implementation or weights.

For [the first note](site/answer-or-review.html), the page metadata and version are in [the catalog](site/projects.json). Rebuild the lab header and both share pictures with `node scripts/render-art.mjs scuba-labs --cards-only` after a change to the label or the evidence. Run the build and checks above. Download the two files from the local note into one folder, run `python3 recount.py` there and compare both tables and the change counts. Check that the notices match the files. For a correction, preserve the earlier version where possible and date the explanation at the original address.

## Publish it

You need a Cloudflare account. The first time, run `npx wrangler login` and `npx wrangler pages project create scubalabs --production-branch main`. For your own copy, use your own project name, and change `url`, `source` and `github` in [`site/projects.json`](site/projects.json).

```bash
SOURCE_SHA=$(git rev-parse HEAD) node scripts/build-site.mjs
npx wrangler pages deploy dist --project-name scubalabs --branch preview
npx wrangler pages deploy dist --project-name scubalabs --branch main
```

The second line makes a preview. [Cloudflare previews are public by default](https://developers.cloudflare.com/pages/configuration/preview-deployments/). Use the local server for unpublished work. The third line updates the production site. To go back, open the project in the Cloudflare dashboard and roll back to an earlier deployment.

## Use the design in a project

A project keeps its own copy of the files that it uses. Nothing loads from here at run time.

1. Add `flame-carbon.json` to the project, with its id and the files it needs:

   ```json
   {
     "project": "scubadive",
     "files": {
       "site/assets/favicon.svg": "icons/scubadive/favicon.svg",
       "site/assets/fonts/host-grotesk.woff2": "fonts/host-grotesk.woff2",
       "site/assets/fonts/HostGrotesk-OFL.txt": "fonts/HostGrotesk-OFL.txt"
     }
   }
   ```

2. Run `node scripts/vendor.mjs ../scubadive`. It copies the files and records the version, the commit and the SHA-256 of each one. A font always travels with its licence.
3. Later, `node scripts/vendor.mjs ../scubadive --check` says if a copy has changed or is out of date. If the record is not in the root of the project, add its place to both commands: `--record docs/flame-carbon.json`.

To change a mark or a headline, edit [`design-system/manifest.json`](design-system/manifest.json), then draw the files again. You need [uv](https://docs.astral.sh/uv/) for the SVG files, `rsvg-convert` from librsvg for the icon PNG files, and Playwright with Chromium for the headers, the cards and the still prints of the diver and the crew.

```bash
uv run --with fonttools==4.60.1 --with brotli==1.1.0 scripts/generate-assets.py
node scripts/render-png.mjs
node scripts/render-art.mjs
```

## Licence

[Apache-2.0](LICENSE). Host Grotesk and Martian Mono are under the [SIL Open Font License](design-system/fonts), and [`site/decide.json`](site/decide.json) is under CC BY-SA 4.0. Some code in [`diver.js`](design-system/diver.js) is under the MIT License, and some in [`solid.js`](design-system/solid.js) under the BSD 2-Clause License. [NOTICE](NOTICE) has the details, and covers the names, the marks and the trademarks of others.
