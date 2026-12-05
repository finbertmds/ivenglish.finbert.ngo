# SEO audit and implementation

Reviewed: 5 December 2026. Production origin supplied by the owner: `https://ivenglish.finbert.ngo`.
Scope: source audit, implementation and local production validation. No deployment, Search Console access, live indexation assessment or ranking forecast was performed.

## Initial audit and prioritized plan

The original project was Vite 6, React 18 and TypeScript, with one client-rendered entry point and state-based practice screens. `index.html` contained an empty `#root`; `src/main.tsx` mounted the application. There was no URL router or server renderer. Educational content was available only after starting a practice session.

| Priority | Finding and source evidence | Impact | Implementation plan and outcome |
|---|---|---|---|
| P0 | Empty initial HTML in `index.html`; session-gated content in `src/App.tsx` | Reference content depended on JavaScript and interaction | Generate public HTML at build time, keeping Vite and the practice app. Completed. |
| P0 | No crawlable reference routes or ordinary internal links | Verbs and groups could not be discovered as individual resources | Add hubs, verb lessons and six pattern lessons; connect with navigation, breadcrumbs and related links. Completed. |
| P1 | Only a shared title; missing descriptions, canonicals, social cards, icons and structured data | Weak page identification and sharing | Centralize settings and generate unique metadata and matching JSON-LD. Completed. |
| P1 | No robots.txt or XML sitemap | No explicit sitemap discovery | Generate from the same eligible route list. Completed. |
| P1 | Vite used relative `base: './'`; README promised subdirectory hosting | Nested-page assets would resolve incorrectly | Use explicit `VITE_BASE_PATH` consistently for assets, links and absolute URLs. Root and `/learn/` builds validated. |
| P2 | Homepage H1 was “Hôm nay”; radio-role buttons lacked radio keyboard behavior | Unclear public topic and inconsistent assistive semantics | Add a descriptive persistent H1, use labelled toggle-button groups and keep logical headings and skip links. Completed. |
| P2 | Practice code and all sentence data loaded on first visit | Unnecessary initial JavaScript | Load exercise, summary and progress screens on demand; reference pages need no JavaScript. Completed. |
| P2 | No measured production CWV or lab audits | Performance claims could not be substantiated | Run local mobile Lighthouse and browser checks; collect field data after deployment. Lab checks completed; field checks pending. |

Existing strengths retained: system fonts, no external font downloads, no content images, visible keyboard focus, responsive layouts, local progress storage, IPA, click-triggered audio and speech fallback. Local macOS voice recordings remain excluded from default production builds.

## Architecture and rendering

```text
/                         practice app + static learning introduction
├── /verbs/               complete reference table and V1/V2/V3 guide
│   └── /verbs/<id>/      68 individual lessons
└── /patterns/            learning-group hub
    └── /patterns/<id>/   six group lessons
```

There are 77 public URLs, plus a noindex `404.html`. All public pages have static content before JavaScript runs. Every lesson is reachable within two links from the homepage. Personalized study sessions and progress remain application state on `/`; they do not create indexable URL permutations.

`scripts/prerender.mjs` uses Vite's existing TypeScript, CSV and JSON transforms with React's server renderer. It generates directory `index.html` files after the normal Vite build. Reference pages receive HTML and CSS without module scripts or module preloads. The homepage includes initial practice HTML, which the existing client renderer replaces with browser-specific progress; no personalized progress is embedded in the build. Device capability alerts wait until the client is ready.

The Vite development plugin renders the same learning templates during `npm run dev`. Production needs only static-file hosting; no Node server or framework migration was introduced. Build-time rendering uses existing dependencies.

Google recommends server or pre-rendering because it can help users and crawlers, including bots that do not execute JavaScript. See [JavaScript SEO basics](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics).

## Metadata and structured data

| Concern | Source of truth |
|---|---|
| Production origin and path | `.env.production`: `VITE_SITE_URL`, `VITE_BASE_PATH` |
| Site name, language, locale and URL helpers | `src/seo/config.ts` |
| Public route list, content eligibility and unique titles/descriptions | `src/seo/content.ts` |
| Head tags, canonical URLs, JSON-LD, robots and sitemap | `src/seo/render.tsx` |
| Visible lessons, tables, breadcrumbs and related links | `src/seo/LearningPage.tsx` |
| Build integration | `scripts/prerender.mjs`, `vite.config.ts` |
| Independent generated-output checks | `scripts/check-seo.mjs` |

Each public page has one title, description and H1; a clean self-referencing canonical; matching Open Graph and Twitter metadata; and Vietnamese document language. English forms and examples use `lang="en"`. English examples inside Vietnamese lessons are not separate translated pages, so hreflang would be inappropriate. Add reciprocal hreflang only when complete translated locale routes exist.

Public icons are `favicon.svg`, a multiresolution `favicon.ico`, and a 180×180 Apple touch icon. A 1200×630 PNG provides an absolute social-card URL with dimensions and alternative text. These are lightweight deterministic assets; no author, publisher identity, social account, review or rating was invented.

JSON-LD describes the visible material with `WebPage`, `DefinedTerm` on verb lessons, and `BreadcrumbList` where breadcrumbs exist. `DefinedTerm` is semantic Schema.org markup, not a promise of a Google rich result. There is no fabricated `Article` author, `Product`, `AggregateRating`, FAQ or course certification markup. JSON serialization escapes `<` before insertion into script elements.

The artifact validator checks JSON parsing, relevant properties and consistency with visible text. This is not a substitute for Google's external eligibility tests. After deployment use the [Schema.org Validator](https://validator.schema.org/) for the vocabulary and [Google Rich Results Test](https://search.google.com/test/rich-results) for supported features such as breadcrumbs. See [Google's structured-data introduction](https://developers.google.com/search/docs/appearance/structured-data/intro-structured-data).

Canonical URLs, social URLs and sitemap locations all derive from the configured HTTPS origin and base path. Query parameters do not generate extra pages. No invented modification dates, sitemap priorities or update frequencies are emitted. `404.html` is noindex and has no canonical.

## Content strategy and quality controls

The audience is Vietnamese learners of English. The conversion is starting a practice session; SEO pages first answer the learning question independently.

| Priority | Topic cluster and intent | Distinct value |
|---|---|---|
| 1 | “bảng động từ bất quy tắc V1 V2 V3” → `/verbs/` | Existing 68-word reference, meanings, clear explanation of the three forms, direct links to full lessons |
| 1 | “[verb] V2 V3”, past forms and pronunciation → one `/verbs/<id>/` page | Every form and variant, IPA, Vietnamese meaning, three contextual examples with translations and grammar explanations |
| 2 | Learning by pattern → `/patterns/` and six group pages | Actual membership tables, recognition rules, exceptions, mnemonic tips and links for comparing groups |
| 3 | Additional usage questions identified after launch | Expand the appropriate existing lesson using observed queries and reviewed examples before creating more URLs |

Demand and competition have not been quantified: no keyword export, traffic history or Search Console data was supplied. These priorities follow product fit and existing data coverage, not invented search-volume estimates. Before expanding the corpus, inspect actual results and document what a new lesson adds.

The shared datasets remain authoritative: `docs/irregular-verbs.csv`, `src/data/ipa.json`, `src/data/sentences.json` and `src/data/groups.ts`. The CSV and audio generator now reference the dataset's existing `docs/` location. Each published verb must have pronunciation and all three translated, explained examples. Existing data tests enforce full dataset consistency; the route eligibility gate excludes incomplete entries. Current coverage is 68 verbs and 204 examples.

Each detail page contains the answer near the top, a forms/pronunciation section, contextual examples and related verbs from its actual learning group. Specific notes cover `read`, `be`, `get` and `learn`. Pattern pages show their real tables, examples and exceptions. No tense-by-tense URL multiplication, alternate-spelling pages, empty categories or keyword-only pages were added.

AI search readiness uses the same public HTML, descriptive links, complete examples and semantic tables as ordinary users. No separate bot version or AI-only content is served. No citation uplift is claimed, and no speculative discovery protocol is required. Google's [AI features guidance](https://developers.google.com/search/docs/appearance/ai-features) states that normal SEO foundations remain relevant and special AI markup is unnecessary. Robots currently permits all crawlers; decisions about training crawler access can be made separately from search discovery.

Future content review should prioritize actual query impressions, reading-to-practice engagement, accuracy and usefulness. Add author credentials or source attribution only when verified information is supplied. Do not claim comprehensive dictionary coverage: the pages explicitly describe the application's learning dataset and context-dependent meanings.

## Performance changes

- Reference routes load zero application JavaScript. All main content is immediately present in HTML.
- `SessionView`, `Progress` and `Summary` are lazy-loaded on the homepage. Within this implementation, the initial bundle fell from 230.68 KB to 167.35 KB uncompressed, and from 71.41 KB to 55.96 KB gzip (about 27% and 22%). Deferred chunks still download when those screens are used; total code was not claimed to shrink by that amount.
- Existing system fonts avoid font-loading shifts. The site has no hero images needing LCP image optimization. Social and favicon assets are not inserted as layout images.
- Audio remains initiated by user action. The default production bundle contains no local `audio/words` paths and exports no local voice recordings. IPA and browser speech fallback remain available.
- The homepage is pre-rendered instead of showing a blank loading shell. Static lessons have no hydration work. Reduced-motion settings disable transitions.
- No production dependency was added. Lighthouse was installed in a temporary directory solely for auditing.

## Validation

### Production build

`npm run build:production` passes: TypeScript, Vite build, 77 prerendered pages plus 404, then indexable artifact checks. `.env.production` supplies the real root origin. `VITE_BASE_PATH=/learn/` was also built and checked with a reserved `.invalid` test origin; fixture URLs were replaced by the final production build.

### Existing tests

`npm test` passes all 37 tests across three files: learning data, grading, scheduling, sessions, storage and related features.

### Generated SEO checks

`npm run seo:check` validates every HTML output: unique metadata, language, one H1 and heading order, canonical and social URLs, parseable and content-consistent JSON-LD, three examples per verb, internal links and local assets/fragments, homepage reachability, absence of module scripts on reference pages, noindex 404 behavior, and canonical sitemap membership. `--require-indexable` rejects a preview-only build. Both root and subdirectory builds pass.

If an origin is deliberately unset, preview pages are noindex, absolute canonical/social URLs are omitted, and robots does not advertise a sitemap. The empty preview sitemap is a placeholder and must not be submitted. Production checks reject this configuration.

### Browser checks

Headless Chrome checks pass at a 390 px mobile viewport: no horizontal page overflow on homepage and `read` lesson, practice start/exit, flashcard grading, cloze and typing feedback/next actions, progress view, persisted history after reload, and no page errors or failed requests. Homepage, verb hub, `be` lesson and i–a–u pattern remain readable with JavaScript disabled. Mobile and desktop screenshots were visually inspected. The Vite development lesson response was also checked.

### Lighthouse audits

Lighthouse 13.7.0, local production files served by Python, default mobile emulation, simulated network throttling and 4× CPU slowdown. Final measured summaries are saved in [seo/lighthouse-summary.json](seo/lighthouse-summary.json).

| Page | Performance | Accessibility | SEO | LCP | CLS | TBT |
|---|---:|---:|---:|---:|---:|---:|
| `/` | 100 | 100 | 100 | 0.8 s | 0 | 10 ms |
| `/verbs/read/` | 100 | 100 | 100 | 0.8 s | 0 | 0 ms |

These are individual local lab runs, not production or field CWV measurements. Lighthouse does not establish real-user INP; TBT is reported separately. Scores vary, and an accessibility score does not establish full WCAG conformance. Remaining diagnostics include render-blocking CSS and local-server cache/compression behavior; production host settings require verification.

## Build and deployment

```bash
npm test
npm run build:production
# Deploy the entire dist/ directory, including all nested index.html files.
```

The checked-in `.env.production` contains public SEO settings, not credentials. Local overrides belong in `.env.production.local`; shell variables override env files. For an actual subdirectory deployment, set `VITE_BASE_PATH` before rebuilding and ensure the origin's root `/robots.txt` advertises the subdirectory sitemap. Never move a root build beneath a directory without rebuilding.

The host must serve generated directory indexes and genuine HTTP 404 responses using the generated `404.html` when supported. Do not configure a blanket SPA fallback to the homepage: it creates soft 404s and conceals missing lesson URLs. Redirect HTTP to HTTPS, alternate hosts to the canonical host, and slashless directory URLs to the trailing-slash version in one hop. Prefer Brotli/gzip; cache hashed `/assets/` files for a year with `immutable`, and allow HTML/robots/sitemap to refresh at each release. Do not cache 404 HTML as successful content.

Vite's preview server is for local inspection; it does not prove deployment status codes or cache rules. No infrastructure configuration was changed because no host was identified. `VITE_INCLUDE_AUDIO=1` remains an explicit opt-in only when the audio is permitted for distribution.

## Post-deployment Google Search Console checklist

- [ ] Verify ownership of `ivenglish.finbert.ngo` (domain or matching HTTPS URL-prefix property). Do not add invented verification tokens.
- [ ] Confirm HTTPS redirects, a single preferred host and trailing-slash behavior; unknown URLs must return HTTP 404.
- [ ] Fetch `https://ivenglish.finbert.ngo/robots.txt` and `https://ivenglish.finbert.ngo/sitemap.xml`; confirm 200 responses, correct content types, the sitemap reference and 77 canonical public URLs.
- [ ] Confirm public pages contain `index, follow`, their own production canonical and valid absolute social-image URLs; confirm 404 remains noindex.
- [ ] Submit the sitemap in Search Console. Investigate rejected or redirected sitemap locations rather than repeatedly resubmitting them.
- [ ] Use URL Inspection live testing for `/`, `/verbs/`, `/verbs/read/`, `/verbs/be/`, `/patterns/` and a group lesson. Check visible HTML, crawl access and Google-selected versus declared canonical after indexing.
- [ ] Run Schema.org Validator and Google Rich Results Test; inspect breadcrumb eligibility. An unsupported DefinedTerm rich result is not itself an error.
- [ ] Review Page indexing for duplicate/canonical disagreements, soft 404s, blocked resources and unexpectedly excluded lessons. Request indexing for representative pages once verified.
- [ ] Record a launch baseline for impressions, clicks, CTR and queries by hub, verb and pattern pages. Review after roughly 2–4 weeks without promising indexing or traffic growth.
- [ ] Review Core Web Vitals when field data is available: target LCP ≤2.5 s, INP ≤200 ms and CLS ≤0.1 at the 75th percentile. Low traffic may not yield enough field data; supplement with deployed PageSpeed Insights and interaction checks.
- [ ] Monitor real user learning outcomes without installing unrequested analytics: agree on any privacy-conscious measurement before adding identifiers. Review dataset corrections and query-driven content opportunities monthly.

Sitemap implementation follows [Google's sitemap guidance](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap). Build success and lab scores do not guarantee indexing, rich results or rankings.
