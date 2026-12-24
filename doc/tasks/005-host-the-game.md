---
status: blocked
owner:
areas: [platform]
spoiler: false
---

# Serve the game on its own subdomain

**Now:** Tri plays a private preview: https://claude.ai/artifact/Uxu19KKiQMRhVSiH1RGijC
**Outcome:** the game is served by personal-server on its own subdomain, and preview saves can be moved with a save code.

## Steps

- [ ] Tri agrees to the subdomain and the restart, which ends live Attrition games
- [ ] Clone and build on boot like Attrition, but serve the static files without a process of its own

## Handover

Read `/home/node/work/docs/personal-server-ops.md` first. The page must be served over HTTPS: browsers only offer the one-tab lock and the clipboard there.
