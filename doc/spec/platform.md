# Platform

## Rules

- TypeScript, Vite, React for panels, `break_infinity.js` for large numbers.
- Static build on its own subdomain through personal-server, like Attrition but with no extra process.
- Saves are browser-only first, with an export code. A username and password save comes later, using an established auth library and a security review.
