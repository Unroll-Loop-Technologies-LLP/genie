# Genie avatar studio

Open index.html in a browser with WebGL 2. Drag either view to turn the model, or use the angle slider. You can change the outfit, shoes and skin tone. Everything runs locally. The link to the main fitting room works inside the Genie project.

## How to make both views

1. In studio.js, assemble() creates three groups for the avatar, clothing and footwear. The helper surface() builds shapes out of elliptical rings. Each ring describes height, width radius, depth radius, horizontal centre, front-to-back centre and optional folds.
2. legsAndShoes() keeps the ankle and foot on the avatar. Adjust the shoe and garment geometry around them. Check all angles after changing a hem. The three sample outfits are illustrations of wardrobe items, created by hand in code.
3. draw() renders the avatar at 512 × 1024. It samples that image on a transparent 64 × 128 canvas without smoothing, then reduces the colour palette. The PNG captures the current angle.
4. Download GLB exports the selected outfit facing forward at a nominal height of 1.68 m. You can import it into Blender to inspect its separate parts. It has no joints, animation, fabric simulation or user measurements.

## Going further

For a production character, create a complete body in Blender. Add one skeleton and attach the clothes to the same bones with skin weights. Test the shoulders, knees and ankles with poses. Give each inventory item a category, a compatible garment model and colour or texture. Where a model is missing, clearly label any approximate preview. A receipt alone cannot supply a garment's shape, drape or exact fit.

The local bundle includes Three.js 0.180.0 and GLTFExporter. See THREE-LICENSE.txt.
