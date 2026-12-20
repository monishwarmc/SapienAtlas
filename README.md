# SapienAtlas

**Author — Monishwar M C**

SapienAtlas is an interactive 3D model of human anatomy. Begin with a portrait or the whole body, follow a point into a tissue, and explore nearby cells. The two adult models have opaque clothing. The graphics, movement and study notes are educational reconstructions. They have not undergone independent medical review.

## Explore

1. Choose **Whole body** to see all regions, or stay in the portrait. Drag to orbit. Shift-drag or right-drag to pan.
2. Tap a point, then scroll or pinch inward. The selected location stays under the camera as the tissue fills the same viewport. For a quick comparison, start on the cheek and then try the surface of an eye. Choose an organ or an anatomical system to visit deeper tissue.
3. Tap another cell in the field, orbit around it and keep zooming to see its interior where available. Choose **Retrace** to return along the same path. Zoom out or press **Home** to explore another region.
4. Search for an anatomical structure or open **Cell library** to start at a cell. Compare regions using the sample choices. Use **Section** to sweep a plane through the anatomy.
5. Play or pause motion and drag the graphs to inspect a moment in the cycle. Values are illustrative. Saved views stay in the local browser.

| Keyboard | Action |
| --- | --- |
| Arrow keys | Orbit |
| + and − | Zoom |
| Enter and Backspace | Go deeper and return |
| Home | Reset the view |
| F | Toggle side panels |
| / | Search |
| Space | Play or pause |

## Detail and scope

The HD viewer uses the higher resolution body meshes and 4096 × 4096 composite body textures. The lightweight file uses smaller meshes and textures. On the hosted version, choose **Settings → Graphics → High** on a device with enough GPU memory. WebGL 2 provides the full lighting and shading. The software renderer uses simplified shading and can run more slowly.

The model follows the selected triangle on the moving surface, then blends into a perspective scene of a representative tissue. The point, region and selected layer guide the sample and local layout. The atlas covers 33 surface landmarks and 49 tissue pathways with 45 distinct cell labels. Of 1,269 geometry records, 1,267 are linked to a sample. The interventricular foramen and interpeduncular fossa have no cell assigned. Multiple structures can share a sample and every tissue contains multiple kinds of cells. The cellular view is a simulation. It cannot identify an actual cell beneath a person's skin.

Registration across reference datasets is approximate. The body scale uses the model's reference height. Magnification in the tissue field varies, some features are exaggerated, and the micro view has no calibrated scale. Do not use the app for measurement, diagnosis or clinical decisions. Review `docs/NOTICES.md`, the license files and the coverage tables before redistributing assets.

## Run locally

Use Node.js 24 and npm. In the extracted `SapienAtlas` folder run

```bash
npm ci
npm run dev -- --hostname 127.0.0.1
```

Open [the local app](http://127.0.0.1:3000). Stop the development server before running the production build.

```bash
npm test
node tools/coverage.mjs
npm run build
npm run start -- --hostname 127.0.0.1 --port 3503
```

## Make the standalone files

The two builds each contain their own models, textures, scripts and local study notes. They are written one directory above the project. The checker compares each embedded model and buffer with its source and checks the script syntax.

```bash
npm run portable
npm run portable -- --hd
node tools/verify-portable.mjs
```

For a static web build, run the following commands and open [the local preview](http://127.0.0.1:8080). Keep all files in `dist/assets` together. The app reassembles each HD model from three downloaded chunks.

```bash
node tools/portable.mjs --site
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
```

On Linux with Mesa EGL and OpenGL ES 3, these optional checks expand and compile the shader programs. Hardware rendering can vary across devices.

```bash
node tools/check-shaders.mjs
python3 tools/check-shaders.py
```

The release checks include the results in `docs/tests.txt`. To confirm the extracted package is unchanged, use `sha256sum -c SHA256SUMS` before rebuilding.

## Optional tutor

The viewer starts with online tutoring disabled. Offline files provide local anatomy notes. To enable server explanations, copy `.env.example` to `.env.local` and fill the two JSON arrays with quoted key strings. Leave an unused array empty. Do not include model names or URLs.

```dotenv
GROQ_API_KEYS=[]
GEMINI_API_KEYS=[]
```

Restart Next.js and enable the online tutor under **Settings**. The route sends general questions and the selected topic, study note and phase to a configured provider. Avoid patient data and personal information. The request filter is limited. Generated explanations may be incorrect. Only the app can resolve local destinations. Try “Show left kidney” or, from a cell, “Where is this found?” and “Compare cells”.

The server discovers models, caches compatible choices per connection for ten minutes and has built-in preferences. An unsupported discovery endpoint has an internal default. There are at most two attempts per provider, each with a 4.5 second time budget including discovery. A quota response pauses the entire provider. Permanent authorization failures disable the key until restart. Provider health and the default 30 attempts per hour are process-local. A failed request can fall back to the alternate provider or local content. No real keys are bundled.

## Deployment

Use a Node host that can serve the GLB and binary files under `public/assets`. Install with `npm ci`, build with `npm run build`, then run `npm run start -- --hostname 0.0.0.0 --port 3000` behind the host's HTTPS routing. Adapt the port to your host. Keep the arrays in server-side secret storage. For any shared deployment, restrict access and add persistent quotas and privacy controls before enabling the tutor. A static host can serve the offline viewer with local notes if its file-size limit permits it. Nothing is published by these build commands.

## Project map

- `app/Atlas.tsx` handles selection, search, mobile and desktop layouts, saved views and assisted navigation. `app/Instruments.tsx` implements graphs, playback and the study tutor.
- `core/viewport.ts` handles model loading, rendering, picking, camera movement and animation. `core/section.ts` intersects the meshes with the current plane. `core/fineHairs.ts` places detail on nearby forearm triangles. `core/materials.ts` modifies material shading.
- `core/field.ts` generates the current tissue, cell and organelle geometry on demand. `core/study.ts` holds the sample mappings and study references. `core/body.ts` holds the regions, system catalogue and movement clocks.
- `core/parts.json` indexes `public/assets/atlas.bin`. Each entry gives a byte start, vertex count, triangle count, bounds and extents. Positions and indices are little-endian unsigned 16-bit values. Decode a component as its lower bound plus its extent times value divided by 65535. Positive X points toward the subject’s left and positive Z points anteriorly.
- `editable/male.blend` and `editable/female.blend` hold the original packed Blender scenes and ten-second actions at 24 fps. The four exported GLBs include Inhale and Blink targets. The live procedural effects belong to the TypeScript renderer.
- `docs/Coverage.csv` and `docs/Pathways.csv` list geometry, movement, sample mappings, references and review status. `docs/NOTICES.md` records provenance and licensing. `docs/tests.txt` lists automated checks.

## Editing assets

The packed scenes can be opened directly in Blender. The diffuse, eye, hair and material images are packed in the scenes and the runtime textures are embedded in the GLBs. Use Blender's **File → External Data → Unpack Resources** in a working copy to edit them. The new material logic and extra hairline geometry are applied by the app. Opening a GLB alone will produce a different result.

Lighting and guide buffers ship prebuilt. To regenerate them in a working copy, run the following commands from the project root. This is optional for a normal installation.

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install numpy scipy embreex
python tools/lighting/bake.py
python tools/lighting/groom.py
npm test
```

The baking scripts expect the supplied GLB names, coordinate convention, primitive layout and mesh names. They write four bytes per vertex for illumination and thickness or proximity. The guide files contain little-endian floats, with nine points per hair and five values per point. The code in `core/fibres.ts` builds tapered ribbons at runtime. Changing the topology, vertex order or the order of the internal atlas requires a fresh bake. Changing the head shape also requires revisiting the fitted hair guides, eye coordinates and landmark mappings.
