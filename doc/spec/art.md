# Art

## Rules

- Ink wash on paper, one red accent, in an invented East Asian-inspired world.
- Brushwork is rough: unsteady lines, dry streaks with paper showing through, broken edges.
- Only the cloth of a banner sways; its pole stays still.
- Scenes are painted by our own WebGL2 shaders and canvas brushwork, once at load. Only small parts move after that.
- The UI uses the same ink style: brushed frames, lines, meters and lettering on paper, drawn with the same brush code as the scenes.
- Choosing a panel moves the view to that panel's part of the castle. Choosing it again returns to the whole castle.
- Moving takes under a second. What is there fades out as the view starts to move, and the next scene is finished when it stops.
- Power, suspicion and resources sit in a slim strip across the top. The sheet on the left belongs to the chosen area.
- The lord is in the barracks when his soldiers drill him.
- News appears at the top of the scene. The bottom is left to the painting.
- Hovering never puts ink behind words.
- Digits are never mistaken for one another.
- The hall, barracks and workshop have a painting of their own, which bleeds in once the view is close.
- Every action, choice in a moment and resource has an ink icon.
- Small ink figures act out what the chosen part of the castle is doing. The whole castle shows none. They are redrawn about 12 times a second, like hand-drawn animation.
- Fights and ascension get an in-game ink animation if time allows. They must work without it.
- ComfyUI on Tri's Main PC may make reference images (`image-generation` skill in `/home/node/work`).

## Decisions

- **This look (2026-12-24).** Tri approved the rough castle scene and wants it across the whole game.
- **Own shader code.** The `ink-wash-painting` skill has no licence. Learn its techniques; copy none of its files into this repo.
- **No PixiJS.** The ink shaders replace it.
