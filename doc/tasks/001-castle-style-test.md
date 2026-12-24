---
status: doing
owner: work-97
areas: [art, platform]
spoiler: false
---
# Paint one castle scene in the browser for Tri to judge

**Now:** docs only, no code.
**Outcome:** a page paints an ink-wash castle that Tri approves or redirects.

## Steps
- [ ] Vite + TypeScript scaffold, lint, typecheck, tests, CI
- [ ] Early reference images for the world, castle and general figure style, shown to Tri
- [ ] Shaders: paper, wetness diffusion along fibres, edge darkening, ink layer
- [ ] Castle composition: tones first, then brushwork, then mist
- [ ] Screenshots checked at full size and zoomed, then shown to Tri

## Handover
Load the `ink-wash-painting` skill (installed in `/home/node/work/.claude/skills/`) and read its `references/materials.md`, `renderer.md`, `composition.md` and `critique.md`.
`corepack pnpm` is broken in claude-rc (missing cached 12.30.1); `pnpm` is not on the PATH. Fix or pin a version first.
Chromium is in `~/.cache/ms-playwright` (build 1243); the `playwright` package is not installed globally.
The GitHub repo did not exist when last checked, so there is no remote yet.
