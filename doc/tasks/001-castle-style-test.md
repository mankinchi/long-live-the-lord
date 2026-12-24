---
status: doing
owner: work-97
areas: [art, platform]
spoiler: false
---

# Paint one castle scene in the browser for Tri to judge

**Now:** one scene is painted and previewed; Tri has not judged it yet.
**Outcome:** a page paints an ink-wash castle that Tri approves or redirects.

## Steps

- [x] Vite + TypeScript scaffold, lint, typecheck, tests, CI
- [ ] Early reference images for the world, castle and general figure style, shown to Tri
- [x] Shaders: paper, wetness diffusion along fibres, edge darkening, ink layer
- [x] Castle composition: tones first, then brushwork, then mist
- [x] Screenshots checked at full size and zoomed, then shown to Tri

## Handover

Waiting for Tri's verdict on the preview (artifact slug `e274b2e6-a369-4ae3-a275-73fc9c5309ab`, republish there). Known weak spots: the near pine looks like a bonsai, the stair slightly like planks.
Reference images were briefed to the image PC session; they land in tower's `/mnt/user/appdata/claude-rc-drop/lltl/round1/`. No reply yet.
Render check: `corepack pnpm build`, then `node scripts/shoot.ts <folder> 30 3.5`. About 40 s without a GPU; pass every moment to one run.
No GitHub remote yet, so nothing is pushed and CI has never run.
