# Winter ice artwork

Created using the built-in imagegen tool, with the user's `Untitled design.jpg`
as the visual reference. Final production files:

- [Frost background](../../desk/media/themes/winter/frost.jpg): 192,246 bytes, JPEG.
- [Transparent igloo](../../desk/media/themes/winter/igloo.png): 85,783 bytes, PNG at 320px wide; alpha retained.
- [Snow cap and icicles](../../web/theme-art/winter-cap.svg): code-native vector UI decoration.
- [Snowflake](../../web/theme-art/winter-snowflake.svg): code-native vector UI decoration.

The generated background and igloo were inspected, then converted/resized with
`sips` for production. Their source images remain in Codex generated_images.
The controls, panels, typography, snow cap and snowflake are implemented in
CSS/SVG; the raster assets contain no interface controls or text.

## Background prompt

Use case: precise-object-edit. Asset type: full-bleed winter website background,
landscape 2048 by 1200 approximately. Edit target: attached mockup. Reconstruct
ONLY its underlying icy aqua background. Remove ALL user interface elements,
all buttons and tools, all large pale-blue and white rectangular panels,
decorative top snow caps, bottom-left igloo and blue snowflake. Fill those areas
seamlessly with the SAME soft-focus pale turquoise ice texture as the reference:
tall translucent white-blue icicle formations across the upper fifth, soft frosty
blue below, dreamy subtle white snowy bokeh throughout, no sharp objects.
Faithfully match reference hues, white highlights and blurred texture. Do not
add a barn, forest scene, words, borders, logos, controls or panels. This is a
clean background layer behind a separately coded interface.

## Igloo prompt

Use case: background-extraction. Asset type: transparent game UI decorative
cutout. Reference/target: the small icy-blue igloo at the very bottom-left of the
attached mockup. Produce only this igloo and its small surrounding white snowbank
on a genuinely transparent background, closely matching its appearance.
Three-quarter view, aqua ice-block dome with subtle masonry joints and pale
textured shading, short entrance tunnel projecting to the right with a dark teal
opening, white powder snow around the base. Exact gentle pastel ice-blue palette
and airy illustrative/photo-collage style of reference. No rectangular backdrop,
no text, no other game elements. Keep whole igloo intact with a little transparent
margin. Wide 3:2 composition; igloo should occupy most of frame.
