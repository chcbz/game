# Skill Shelf

[Skill Shelf](https://skill.chcbz.net/) is a bilingual directory of 5,012 work skills.

## Build and preview

Use Node.js 22 and Python 3.11 from the repository root. Choose an output
directory that does not already exist. No dependency downloads are needed.

```sh
node check-catalog.cjs
python3.11 build-pages.py dist
python3.11 check-pages.py dist
python3.11 -m http.server --bind 127.0.0.1 --directory dist 8080
```

Serve only the built site, never the repository root. On the production
host the built files reside in `public/`, alongside the maintained assets.
The web server uses `skill.chcbz.net.conf`; the shared metrics server
includes `/home/isp/wsps/skill/metrics/locations.conf`. Certificates and
third-party offline archives are not part of this repository. The MIT
license does not relicense third-party material.

## Directory data

 The English home and the Chinese /zh/
page use the same inventory. The original offline ZIPs, upstream archives, checks and build
inputs stay outside the web root. The public JSON is a source list, not a
redistribution license or an installer.

## Public files

- catalog.js: 120 editorial picks with examples and pinned GitHub paths.
  legacyIDs maps old bookmarks to current installation names.
- community.json: [category, ID, English excerpt, Chinese translation,
  attributed repository, Git revision, folder, source type, pack].
  The source directories use the listed repository. The single-file records
  refer to the exact SKILL.md snapshots in majiayu000/claude-skill-registry-data
  revision 6d43869ea1daecab7efaa0363de9833d83a47e2c; the attributed project may
  have changed or require other tools. Machine translations are informational.
- inventory.json: same file shipped inside the full offline ZIP. IDs are the
  folder names. The URL and blob identify the unmodified source entry, not the
  adapted front matter. Versions are pinned. Source provenance is not a safety
  or licensing assessment.

## Release rules

For the frozen original release, keep 5,000 unique IDs, 5,000 distinct SKILL.md blob hashes and 23 categories.
A replacement must have its own instructions. Do not activate empty folders,
aliases, unverified local file references or snippets that only link elsewhere.
Retain original permission restrictions; preserve originals separately from
runtime folders. Recheck category, rights and dependencies on replacement.
Keep the packs disjoint. The 16 packs must form exactly the same set of files
as the full ZIP's skills/ tree. Check unpacked SHA-256 and Git blob IDs and
verify discovery with the target client in an isolated home without running
third-party instructions. Use the actual installed folder name for search.
A client may namespace skills when they contain upstream plugin metadata.

Run `node check-catalog.cjs` to check all IDs, pins, paths, packs and hashes.
Run `node check-browser.cjs` with Playwright and Chromium (PLAYWRIGHT_PATH,
CHROME, and optional BASE ending in /). Use a local static server for staging.
It tests both locales, filters, bookmarks, pagination, all 5,000 URLs against
inventory.json, and fallback when the index cannot load. Browser checks do not
install skills. Before publishing, compare inventory.json with the full ZIP;
update both pages' query versions when changing assets.

## Navigation and export

The URL fragment stores q, category number, source, pack, saved, page and skill.
Search text is therefore part of browser history but not the HTTP request.
The details copy button and exported links share only #skill=<id>. Saved-only
results use local bookmarks on the receiving device. The export button builds
a JSON file from all matching entries across pages, not the skill files.
Test a direct link with /#skill=pdf and /zh/#skill=pdf. Browser tests use a
fresh context and temporary downloads; they never change the user's bookmarks.

## Google Search and Analytics

The original 5,000 inventory records and ZIPs remain unchanged. work.json
outside public/ is the bilingual source and workflow text for the 12 additions.
The generated public/work.json is their file manifest, not the source.
Run the build and checks above, then test the staged directory before publishing.

The sitemap at https://skill.chcbz.net/sitemap.xml covers 10,074 URLs:
two home pages, two category directories, 46 category pages and 10,024
skill pages. Fragment links remain local directory state. Static pages use
HTML links, reciprocal hreflang and breadcrumb JSON-LD without client JS.
Only the interactive home pages use the opt-in analytics integration.

This site has its own GA4 stream.
Enhanced measurement is disabled. The footer toggle opts in per browser.
The main site sends only the language to the cross-origin metrics frame.
Keep metrics/locations.conf included in the metrics.chcbz.net server and
preserve the separate Kit frame policy. Run check-analytics.cjs with the
browser test environment; it mocks the tag and never submits events.
