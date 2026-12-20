# Asset provenance and acknowledgements

## Reference anatomy

BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International. [License](https://creativecommons.org/licenses/by/4.0/) · [Database and required attribution](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html).

The package contains derived data from [BodyParts3D 3.0](https://dbarchive.biosciencedbc.jp/data/bodyparts3d/20110915/) and [4.0 part-of](https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/). The BP3 and BP4 rows identify the source. Mesh processing includes selection, simplification, coordinate warping, consolidation by identifier, quantization and recolouring. The app adds illustrative motion. Structure identifiers are retained as provided, including some BP identifiers and suffixes. They have not been reconciled against a current FMA release.

[Human Reference Atlas 3D Reference Library](https://humanatlas.io/3d-reference-library). Kristen Browne, Heidi Schlehlein and co-authors. Individual author lists, version, data source, DOI and license appear in the five files in docs/hra. The female uterus, uterine tubes and ovaries come from the [HRA knowledge graph](https://github.com/hubmapconsortium/hra-kg/tree/main/digital-objects/ref-organ), under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). They were separated into named components, simplified, aligned approximately and recoloured. Source models draw on NLM Visible Human data. The combined geometry is an adaptation. No endorsement by the source institutions is implied.

Entries marked diagram are original approximations. These include the external folds, scrotal wall, vaginal canal, female urethra and selected nerve paths. The skin outline is a translucent silhouette of the synthetic exterior.

## Exterior and application

The two adults are synthetic. The meshes use [MakeHuman community](https://github.com/makehumancommunity/makehuman) base geometry, public system assets and morph targets. See [system assets](https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html) and [CC0](https://creativecommons.org/publicdomain/zero/1.0/). Independent adjustments include the adult shape blends, pose, opaque clothing with underlying surface trimmed, custom hair filaments, ambient occlusion, material maps, facial projection and shape key animation. No personal scan or licensed actor likeness was used. The paired face texture reference was generated for this project. Earlier atlas archives were used for comparison only.

The native body colour sources are 2048 × 2048. The face source is a synthetic 1402 × 1122 paired portrait. A 4096 × 4096 diffuse export combines both sources by UV projection. It does not represent a scan at 4K. The light version uses a 2048 × 2048 diffuse map. Eye maps are 1024 × 1024. Hair maps are 2048 × 2048. Repeating detail maps use 512 × 512 tiles.

Inter is bundled under the SIL Open Font License. See docs/licenses for the font, React, React DOM, Three.js and Lucide notices. Runtime dependencies are resolved by the lockfile. Next.js is MIT-licensed. The optional tutor calls the [Groq Chat Completions](https://console.groq.com/docs/api-reference) and [Gemini generateContent](https://ai.google.dev/api/generate-content). User accounts and their own provider terms govern any network use.

## Educational notes

The diagrams and written summaries are original teaching aids. The source for each example appears in Pathways.csv and in Sources & limits. General references include [OpenStax Anatomy and Physiology 2e](https://openstax.org/details/books/anatomy-and-physiology-2e), [Histology Guide](https://histologyguide.com/slidebox/11-skin.html) and [NHLBI](https://www.nhlbi.nih.gov/health/lungs/respiratory-system). The atlas contains no histological photographs or personal health records. Citations indicate reading material. They do not establish independent validation of the drawings or code.

## Section and microscopy edition

The interactive cut lines derive from intersections of the credited triangle meshes. The microscope uses original procedural teaching geometry, schematic particles and simplified structure colours. Interpolated transitions do not provide physical co-registration. The material effects, graph waveforms, times and motions are constructed examples. The data have no independent clinical review. Do not use them to plan, rehearse or evaluate a procedure.

## Material and lighting revision

The renderer adds precomputed visibility, surface relief, procedural skin detail and tapered strands at the hairline. The existing GLB and Blender geometry supply the base. For the cardiac wall, proximity to the coronary meshes influences shading. The colour variation is illustrative. It cannot establish fat location or thickness in an individual. Background reading on [epicardial adipose tissue](https://pmc.ncbi.nlm.nih.gov/articles/PMC5385790/). The microscope uses exaggerated dimensions and false colours to distinguish features. Its membrane folds, filaments and moving particles are generated in software.

## SapienAtlas

Author: Monishwar M C

The surface and internal anatomy retain the sources and licences above. SapienAtlas adds a perspective tissue viewer, point-based navigation, per-cell details, directional studio lighting and a software rendering path. Links in Pathways.csv identify the educational reference for each tissue. Selecting an external point can lead to a representative structure deeper in that region. The location of individual cells is simulated. Absolute distances and colours in these close-ups have no diagnostic meaning.

Additional notes on the associations between tissues and organs draw on the University of Minnesota Histology Guide chapters on [connective tissue](https://histologyguide.com/slidebox/03-connective-tissue.html), [skin](https://histologyguide.com/slidebox/11-skin.html), [blood vessels](https://histologyguide.com/slidebox/09-cardiovascular-system.html), [cardiac valves](https://histologyguide.com/figureview/fig-019-cardiac-valves-and-skeleton/09-figure-1.html), [epididymis](https://histologyguide.com/slideview/MHS-204-testis-and-epididymis/19-slide-2.html), [prostate](https://histologyguide.com/slideview/MH-183-prostate/19-slide-1.html), [ductus deferens](https://histologyguide.com/slideview/MH-182-seminal-vesicle-and-ductus-deferens/19-slide-1.html), [cervix](https://histologyguide.com/slideview/MHS-207-cervix/18-slide-1.html), and [erectile tissue](https://histologyguide.com/slideview/MH-184-penis/19-slide-1.html). Also see the review on [pelvic anatomy](https://pmc.ncbi.nlm.nih.gov/articles/PMC1472875/). No slide images from these sources are reproduced.

