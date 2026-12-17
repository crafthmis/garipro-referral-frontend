# Self-hosted fonts

Loaded with `next/font/local` so the build never downloads fonts from Google.

| File | Font | Source package | Version | Use |
|---|---|---|---|---|
| `Lexend-Variable-latin.woff2` | Lexend (variable, wght axis, Latin subset) | `@fontsource-variable/lexend` | 5.3.0 | App-wide font, `src/app/layout.tsx` (`--font-lexend`) |
| `LeckerliOne-Regular-latin.woff2` | Leckerli One 400 (Latin subset) | `@fontsource/leckerli-one` | 5.3.0 | "GP" logo text, `src/app/login/page.tsx` and `src/components/SplashScreen.tsx` |

Both fonts are licensed under the SIL Open Font License 1.1; the licence texts are in `OFL.txt`.

To update: `npm pack` the package in a scratch folder (not in the repo), copy the Latin `.woff2` from `package/files/`, and bump the version here. Do not add the packages as dependencies.
