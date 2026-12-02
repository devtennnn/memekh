# Third-party notices

MEMEKH uses open-source software. Main licences (production dependencies, checked with `license-checker`):

- MIT (28 packages), Apache-2.0 (7), ISC (3, including `lucide-react`), BSD-3-Clause (1), 0BSD (2)
- **SIL Open Font License 1.1** (6): Inter, Noto Sans Khmer, Anton, Bayon, Moul, Koulen (via `@fontsource`)
- **LGPL-3.0-or-later** (2): `@img/sharp-libvips-*`, used unmodified by Next.js image optimisation
- **CC-BY-4.0** (1): `caniuse-lite` (data by Alexis Deveria and contributors)

Full licence texts are shipped inside each package under `node_modules/<package>/`. Regenerate this summary with:

```
npx license-checker-rseidelsohn --production --summary
```
