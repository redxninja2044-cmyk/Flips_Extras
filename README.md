# Paperback: Readwise Reader

A Paperback (0.9 beta) extension that shows your own Readwise Reader library as novels.

## Install
1. In Paperback: Settings > Extensions > Edit > +
2. Repository Base URL: `https://redxninja2044-cmyk.github.io/Flips_Extras/`
3. Install "Readwise Reader", open its settings, and paste your token from https://readwise.io/access_token

Home shows your Books (EPUBs and PDFs) and a Series row (your Readwise tags); tap one to filter. Each book is one long chapter.

## Hitomi (CGs + Galleries)

`src/HitomiPlus` is a fork of pisshammy's Hitomi extension
(https://github.com/pisshammy/HammyExtensions, see `LICENSE-HammyExtensions`).
Additions live in `src/HitomiPlus/plus.ts`: a gallery type picker (Artist CG, Game CG and
Image Set by default) in settings and in the search filters, and a fixed block on content involving minors.

## Atsumaru (Fixed)

`src/AtsumaruFix` is a fork of Inkdex's Atsumaru extension (https://github.com/inkdex/general-extensions, GPL-3.0, see `LICENSE-inkdex-general-extensions`). It matches both "Manwha" and "Manhwa", since atsu.moe changed the spelling.

## MadaraDex (Browse)

`src/MadaraDexBrowse` is a browse-only extension for madaradex.org's 2026 redesign: search, genre/type/status filters, latest updates and chapter lists. The site only shows page images in its own verified reader, so opening a chapter gives a link to it on the website. The icon comes from Inkdex's madara-extensions (https://github.com/inkdex/madara-extensions).

## NHentai (Favorites)

`src/NHentaiFavorites` is a fork of pisshammy's NHentai extension (https://github.com/pisshammy/HammyExtensions, see `LICENSE-HammyExtensions`). It adds account favorites: a "My Favorites" row on Home and a Favorites managed collection that Paperback can sync in both directions, using nHentai's official API key. The additions are marked in `main.ts`, with helpers in `favorites.ts`, plus the same fixed block on content involving minors as the Hitomi fork.
