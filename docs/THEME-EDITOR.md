# Experimental theme editor

Open Settings → Themes → Open theme editor (experimental). The editor runs
inside settings, available from the server browser, game room and intro.
It does not leave a live room or open a new tab.

Every new theme starts from Classic, regardless of the theme currently in use.
Classic supplies the metal background, silver controls, square inset panels,
Verdana text and yellow selected chat. Optional color presets (Classic silver,
Winter ice, Terminal and Warm paper) change colors while keeping Classic as the
base. Edit the name, interface colors, selected/unselected chat colors,
background, font, button treatment, border width and rounded corners. Static
background options include Classic metal, solid, gradient, dots, grid and the existing Winter
frost image. Frost strength and gradient direction are adjustable.

Changes initially affect only the small game preview. Save & use theme adds or
updates the named theme and selects it in the Themes dropdown. Saved themes
can be selected later, duplicated, deleted, exported as JSON and imported into
the preview. Back to Themes or closing Settings discards unapplied preview edits.
The sticky action bar keeps Save, Import, Export and their status accessible.
Restore defaults returns to Classic and retains the saved theme collection.

Saved themes live on the user's Urbit ship under `ursketch.themes.v1`, through
the existing authenticated preference endpoint and sync mechanism. The selected
custom theme ID lives in `ursketch.settings.v1`. They do not use browser storage
as their source of truth. There are at most 12 themes; the complete collection
is limited to 24 KB, below the existing 32 KB per-preference limit.

Version 1 files use `format: "ursketch-theme"` and `version: 1`, with `base: "classic"`, a name,
whitelisted six-digit hex colors, background/font/button enums and bounded
numeric controls. Export omits the ship-local ID; importing creates a new theme
only after Save. Import reads at most 24 KB and rejects malformed JSON, other
versions and invalid colors. Arbitrary CSS, JavaScript, external image URLs and
additional fields are not applied. No theme file executes code or performs
remote asset requests. The frost option uses already-distributed cached artwork.

Custom themes use the standard game layout; they do not reproduce built-in
illustrated decorations or arbitrary custom geometry. The white drawing canvas,
actual drawing pixels, drawing colors, player-status colors and game logic remain
controlled by the game. The preview shows those protected areas. Contrast hints
help catch hard-to-read color combinations, without preventing intentional
choices. The editor's controls retain readable neutral styling. There are no
per-frame render loops or ship writes while changing a preview.
