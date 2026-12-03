# Habitat original apartment

`habitat-apartment.glb` is an original, procedurally modelled demonstration apartment. It contains no downloaded models, textures, photographs, or third-party creative assets. Units are metres. The six rooms share their measurements with the interactive SVG plan through `src/components/tour/rooms.json`; door openings are defined in `walls.json`.

Interior: 70 m². Terrace: an additional 9 m². Furnishings, architectural dimensions and property association are fictional and illustrative. This is not a surveyed architectural plan or a commercial property listing.

Regenerate from the project directory using `npm run model:generate`. The generator uses the installed Three.js GLTFExporter. There is no panorama asset and the application does not expose a 360° panorama mode.

Camera navigation uses a 1.6 m eye height, 0.19 m collision radius, shared walls and furniture obstacle rectangles. The GLB is loaded through Drei `useGLTF`; the SVG plan remains available without WebGL.
