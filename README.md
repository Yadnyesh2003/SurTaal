# SurTaal

A tabla practice website. Instructors write taals, kaydas, relas and chakradhars. Students play them, follow the bols and practise with a harmonium lehra.

There is no server. Items an instructor saves stay in that browser (`localStorage`).

## Run it

```
npm install
npm run dev        # work on it
npm run build      # static site in dist/
npm run preview    # serve dist/
npm test           # unit tests
npm run e2e        # browser tests, after a build
```

`dist/` can be put on any static host. It must be served over HTTP; opening `index.html` from disk does not work.

## Writing bols

| Write | Meaning |
|---|---|
| `dha dha ti te` | one bol per beat |
| `[dha dha]` | bols that share one beat |
| `\|` | end of a vibhag |
| `S` | pause, also inside brackets: `[S dha]` |
| `tirakita` | the same as `[ti ra ke te]` |

Text plays exactly as written: a dohra written as `[dha dha] [ti te]` is already dugun and is not doubled again. A tihai or chakradhar may end with one extra beat after full avartans; it sounds on the next sam.

## Adding default compositions

1. Write the item on the instructor page and press **Export**.
2. Put the file in `assets/presets/`. To fill an empty template, such as `teentaal_rela.json`, use the same file name.
3. Build again.

## Adding a lehra

Add a file to `assets/lehras/`, using one of those there as a model. `S r R g G M M# P d D n N` are the notes (`M#` is tivra), `'` is the upper octave, `.` the lower, `-` holds the note, and `[M P]` splits a matra. The lehras included are drafts and should be checked by a musician.

## Design

`DESIGN.md` describes the look. All colors, sizes and spacing are tokens in `src/styles/tokens.css`. Images, with their source and license, are listed in `assets/images/README.md`.

## Code

- `src/domain`: taals, notation, composition rules, timeline
- `src/audio`: one clock that drives tabla and lehra
- `src/store`: presets, saved items, editor and player state
- `src/components`, `src/pages`: the interface
