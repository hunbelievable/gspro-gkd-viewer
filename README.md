# gspro-gkd-viewer

A browser viewer for GSPro course files (`.GKD`). Drop in a course file to see its layout, and
optionally lay a round's shots over it. React, TypeScript and Vite; the file is read in the browser
and nothing is uploaded.

## What it shows

- A course overview with the out-of-bounds boundary and hazards.
- A hole list, and per hole: par, index, tee distances, pins by day, aim points and nearby hazards.
- Shots: choose **Load Shot Data**, then paste the text of the **Shot Data** tab from an SGT portal
  scorecard and pick the tee. Positions are approximate: each shot is placed on the straight line
  from tee to green by its remaining distance (left and right are not shown), and putts at the green.

## Run

Needs Node.js (the Docker build uses Node 22).

```
npm install
npm run dev        # development server; the address is printed
npm run build      # type check and build into dist/
npm run lint
```

Or serve the built app from a container:

```
./build.sh
docker run -p 8080:80 gkd-viewer:latest     # then open http://localhost:8080
```

## Layout

| Path | What |
|---|---|
| `src/components/` | course map, hole list and detail, file drop, shot loader and table |
| `src/utils/parser.ts` | reads a `.GKD` and maps course coordinates to the drawing |
| `src/utils/shotParser.ts` | reads pasted SGT shot data and places the shots |
| `src/types/` | the course and shot data shapes |

## Licence

Copyright (C) 2026 hunbelievable.

Code: [GNU AGPL-3.0-or-later](LICENSE). Writing and measurements (this README and `docs/`): [CC BY-SA 4.0](LICENSE-DOCS).
Use it, change it, share it. Anything built from it must be released under the same terms, with its source,
including a modified copy that is run as a hosted service.

GSPro, Uneekor and SGT are trademarks of their respective owners. This project is
independent and not affiliated with or endorsed by any of them.
