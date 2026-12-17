# Itty Lab — Mandatory NFT Layer Production Rules

## 1. Locked master assets
- Locate and inspect the approved straight, tilt-left and tilt-right base pencil PNGs. Never redraw, resize, stretch, rotate, crop or overwrite them.
- Record each master canvas size and SHA-256 hash. All layers for a pose must share its exact canvas dimensions and origin.
- Preserve the eraser, ferrule, barrel, wood and graphite geometry.
- Use the original supplied HOJ logo asset when a logo is requested. Never recreate it. For text-only designs use HOJ without a crown.

## 2. Fixed shoulder anchors
- Establish left and right shoulder attachment coordinates for each master pose using the approved arm reference. Left/right refer to image coordinates.
- Store pixel coordinates in anchors.json, along with canvas dimensions and pose ID. Do not guess coordinates; request approval of an annotated preview before locking them.
- Every arm expression must start at these exact anchors. Only elbow, wrist and hand positions may vary. Do not move shoulders to fit clothing.

## 3. Clothing
- All garments must be sleeveless, including jackets, polo shirts, T-shirts and undershirts.
- Fit the neckline snugly around the pencil barrel. Use realistic 3D fabric shading, seams and folds.
- Create clothing on the armless master body, then isolate only the garment as a transparent RGBA PNG. Do not include body, face, hair, hands, arms, shadows outside the garment or background.
- Use the same garment file for every compatible arm expression within a pose. Create separate aligned variants for the three base poses.
- Keep arm openings compatible with the fixed shoulder anchors. Never bake arm gestures into clothes.

## 4. Expressions
- Separate face, rear arms and foreground arms into independently composited PNGs. Split shoulder/forearm occlusion where needed; do not duplicate pixels between arm passes.
- EXP001 Chill: hands near pockets (do not require actual pockets).
- EXP002 Hype: both arms raised.
- EXP003 Fierce: clenched fists.
- EXP004 Glitch: use approved gesture reference.
- EXP005 Focused: one hand on chin, other arm supporting it.
- EXP006 Relaxed: relaxed arms.
- Maintain consistent arm thickness, glove proportions, lighting and shoulder joints. Match arm colour/material to the selected body using approved variants or masks.
- Male eyes must have no eyelashes.

## 5. Compositing order (back to front)
Background → rear arm segments behind body → locked base body → body colour/material/pattern overlays → face → clothing → accessories as appropriate → foreground arm/hand segments → foreground effects.
Use explicit masks or additional passes for occlusion when necessary. A hand on the chin must appear above the face; crossed arms must appear above clothing. Do not assume one universal arm z-index works for every pose.

## 6. Suggested asset structure
```text
public/itty/
  straight/
    base.png
    anchors.json
    clothing/CLT002.png
    clothing/CLT003.png
    clothing/CLT004.png
    expressions/EXP005/face.png
    expressions/EXP005/arms-back.png
    expressions/EXP005/arms-front.png
  tilt-left/...
  tilt-right/...
  shared/hoj-logo.webp
```
Adapt this structure to the existing repository rather than replacing working code. Keep King and Queen 1/1 assets separate from community random generation.

## 7. Validation and implementation
- Inspect existing project and assets before editing. Preserve existing functionality.
- Build a compositor using the existing stack (e.g. Sharp for server PNG export and ordered transparent images for browser preview). Use exact pixel alignment without per-layer auto-fit.
- Validate dimensions, RGBA transparency, master hashes, anchor coordinates and layer availability. Reject incompatible or missing combinations rather than silently stretching assets.
- Make a contact sheet of the same CLT004 denim vest with all six expressions for each available pose. Inspect for neck gaps, floating arms, duplicated gloves, sleeve remnants and occlusion errors.
- Start with the straight pose and CLT004 + EXP002 + EXP005. Obtain approval before batch production.
- Report which files were created, what was tested and what remains missing. Never claim generated previews are pixel-perfect production assets without validation.
- If an approved asset is missing or an image generation capability is unavailable, report it and request the asset. Do not invent a replacement master or use placeholder art as final artwork.

## 8. Preserve uploaded layer artwork
- Keep the supplied source PNG unchanged outside the public asset directory.
- Preserve the original pixels, scale, colours and details of uploaded trait artwork. To isolate a trait from a full-pencil reference, change only the alpha mask and use whole-pixel placement when alignment requires it.
- Keep isolated artwork separate from the locked base. For patterns, clip to the barrel and preserve the eraser, ferrule, wood, graphite and silhouette.
- Ask before resampling, warping, retinting, redrawing or adapting an upload to a different pose. If exact alignment cannot be achieved with a mask and whole-pixel placement, flag the mismatch and request aligned artwork.
- Record source and layer hashes and placement for supplied 3D patterns in `artwork/pattern-source-lock.json`. Run the layer audit before changing or registering an uploaded pattern.
