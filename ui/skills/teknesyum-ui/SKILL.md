---
name: teknesyum-ui
description: Interface standard — the rules live on the private shelf, this skill reads them and the scanner enforces them. Use when changing an interface, adding an update or installer surface, or editing a README. React, Electron, WPF, Avalonia. Needs a teknesyum-ui.json.
---

# Teknesyum UI

## Gate

Look for `<project>/.claude/teknesyum-ui.json`, then `~/.claude/teknesyum-ui.json`.
The project file overrides the machine file field by field.

| Found | Do |
|---|---|
| Neither | **Do not apply this standard.** Keep the project's own style. If the turn produced UI, say once: `node <plugin>/scripts/setup.js` installs one. Do not repeat it. |
| `off: true` | Same, and do not offer. |
| A file, not off | In force. Its `note:` field beats everything below. |

A SessionStart hook already checks this on its own: it says nothing when the project is
untouched or clean, and tells the agent to run setup and scan first when UI files exist
with no config, no audit yet, or a layout hash that changed since the last audit. A
PreToolUse hook blocks writing a UI file outright when there is no project config at all.
Follow what either one says before continuing the user's request.

## Where the rules are

The written standard is not in this file. It lives on the owner's private shelf and is
read on demand:
```
node <plugin>/scripts/raf.js <book>
```

| Work | Book |
|---|---|
| Any interface: colour, motion, forms, text, desktop window, verification, report | `ui-duzeni` |
| Update, auto-update, sync surface, installer window | `guncelleme-paneli` |
| Theme list, picker, light theme, switching while the app runs (`scaffold.js temalar [Ad] --react/--avalonia/--wpf`) | `temalar` |
| "Bize ulaşın", feedback, bug report from inside the app (`scaffold.js bildirim [Ad] --react/--avalonia/--wpf`) | `bildirim` |
| README or repository document | `readme-protokolu` |
| Which preference books exist | no argument, it lists them |

Read a book **once per session**, when the work actually touches it. If it is already in
this conversation and no compact has happened since, do not read it again. The shelf is
the single source: never restate its rules here, in a project file, or in a comment.

If `raf.js` exits 1 there is no shelf on this machine. Then only the scanner's mechanical
rules apply — say so once, and do not invent a rule the scanner does not hold.

Shelf books are enforced like the plugin's own rules, for any work, not only UI. When a hook
names a pending book: read it, bring the project in line, then record it with
`raf.js --uydu <book> --project <root>`, which refuses while its checks fail. `raf.js --uyan`
lists the books that fit this project and their state.

## Values

Never type a colour, radius, duration, size or spacing step. Setup generated them into
the project; read the one you need.

| Need | Read |
|---|---|
| Any token | the project's `theme.tokens.json`, or `--tk-*` in its `theme.css` |
| WPF / Avalonia resource names | its `Theme.xaml` / `Theme.axaml` |
| Framework quirks | `references/platform.md` |
| Checking a fixed window is actually usable in the real build | `references/primary-action-visibility.md` |

## Check

```
node <plugin>/scripts/scan.js <project-root>
node <plugin>/scripts/scan.js <project-root> --files a.css,b.tsx
```

The scanner is the mechanical rule set — tokens, states, motion properties, accessible
names, locale keys, and the update panel's contract. `--files` limits it to the files the
turn touched; the whole tree is only worth scanning when the work was broad.

## Update work

Asked for an update, auto-update or sync surface: read `guncelleme-paneli`, then write it
with `scaffold.js kur <Name>` / `scaffold.js durum`. Never hand-write the panel — the
template already carries the step contract, the creeping ceiling and the 16 ms timer, and
`scan.js --rules guncelleme` checks that what is in the project still matches.

A determinate progress bar takes `scaffold.js ilerleme` (`ProgressBar.tsx` +
`progressbar.css`); Electron adds `--electron` for the main-process half: `Work` (one channel
`work:progress`, each stage its own fixed percent range, repeats suppressed, `finish(ok)`) and
`fstree` (`copyTree`/`removeTree` through a 32-lane async pool). Never `cpSync`/`rmSync`
recursive in work that reports progress (`guncelleme/senkron-toplu-dosya`); a Tauri window checks `core/tauri-hidden-launch`,
`core/fixed-window-no-shrink` and `core/fixed-window-maximize-open`, a long `invoke`/`spawn`
call with no feedback checks `guncelleme/uzun-cagri-ilerlemesiz`, and a silent background
loop checks `guncelleme/sessiz-dongu`.

### Ana pencere

Unless the project's config sets `"pencere": "normal"`, the main window opens maximized
(Avalonia/WPF `WindowState="Maximized"`, Electron `win.maximize()`, Tauri
`"maximized": true`). A saved layout restores only the normal size and position; the
opening state is always maximized. Installers and small fixed-size tool windows are
exempt. `scan.js` checks this as `kabuk/pencere-maximize`.

### Okunurluk ölçeği

Logical-pixel floors are not enough on a big screen at 100% Windows scale. At 2560x1440 and
100%, body text must be at least 20 px effective and nav/button icons at least the text
size (IconSize3 or larger, never IconSize1/2). Apps ship an in-app scale (Avalonia:
`UygulamaOlcegi` from `scaffold.js ustcubuk`): default from the logical screen height
(>=2000 -> 1.5, >=1300 -> 1.25, else 1.0), Ctrl +/-/0, saved, and applied to tooltips and
popups too. `scan.js` checks icons as `okunurluk/simge-taban`; `uc` adds the 2560x1440 capture.

### Sürüm yazısı

The version text in a title bar is a button, never plain text: accessible name `update.check`,
quiet grey (`--tk-text-muted`, the only grey), smallest type step, borderless; hover and focus turn
`--tk-renk-1`. One click checks for an update: the check shows `update.checking` in a top-left pill under the title bar (theme panel fill, 240 ms fade, no underline on hover); if current, the same pill turns green with
`update.current (vX.Y.Z)` and closes itself; if new, it downloads, installs and restarts without asking, through
the update panel. The user setting `onayIste` (`update.confirmSetting`, default off) asks first:
the panel then shows two buttons only, `Güncelle` (primary) and `Sonra`, with the notes. A failed check shows a one-line red pill in the same place
with the reason. Templates: `durum` (`VersionButton`, `mountVersionButton`, `SurumDugmesi`);
`scan.js` checks this as `guncelleme/surum-tetik`. The version sits right after the app name,
in the title bar's `version` slot (React) / `Surum` (Avalonia), never in `language`/`Ek`.

### Üst çubuk düzeni

Every app has the same title bar; a project builds its own additions on top of it, never
around it. Left: the app's own logo (`logo` / `Logo`), the two-part name, then the grey version
button that checks for an update on click (`version` / `Surum`). Right, left to right: sync,
update badge (`update` / `Rozet`), app tools (`Ek`), scale (`ScaleSwitch` / `OlcekGoster`), the
TR/EN switch (`LangSwitch` / `Dil`), Destek Ol, Teknesyum, window buttons. `kabuk/ustcubuk-sirasi`
fails a changed order, `kabuk/olcek-elle` a hand-written scale control.
The name's second part starts with a capital and takes Renk 2 (`QuizLoop`; `kabuk/ad-iki-parca`).
The logo is the project's icon. An old `ustcubuk` copy is re-scaffolded, additions moved onto it.

### Eylem satırı

A row holding more than one button (card, panel, dialog footer) wraps: `flex-wrap: wrap;
min-width: 0`, so a narrow card or a large text scale never pushes a button past the edge
(`kabuk/eylem-sarmali`). A cover or decoration image shows only when it loads: `onError`
hides it, no broken-image icon.

## Precedence

1. The config's `note:` field.
2. The shelf book for the work at hand.
3. `scan.js` findings.
4. `references/platform.md`.
5. The project's existing style.

A rule that is not on the shelf and not in the scanner is not part of the standard. Do not
infer one.
