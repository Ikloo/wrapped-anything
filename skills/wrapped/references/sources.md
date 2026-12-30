# Where the data lives

Probe the first source that fits, then the rest. Prefer a counted primary source over a page that quotes it. For anything not listed: look for an export, an API, a feed or sitemap, a connected tool, then the web.

| Resource | Probe | Watch for |
|---|---|---|
| Git repo, GitHub repo or account | Use the scripts: [git.md](git.md) | Extra colour from `gh api`: releases, stars, and search `total_count` for merged PRs and issues. Stars today are not stars gained |
| Package | npm: `api.npmjs.org/downloads/range/START:END/NAME`. PyPI: `pypistats.org/api/packages/NAME/overall` | npm caps a range at 18 months and lags a day or two; PyPI Stats keeps 180 days. Downloads include CI |
| Website or product | Changelog, blog, sitemap `lastmod`, status page history, app store listing, Wayback CDX API | `lastmod` often means redeployed. Marketing totals are claims: attribute them |
| Company | Annual report, filings (SEC EDGAR `companyfacts` JSON), newsroom, careers page | Fiscal year is not calendar year |
| Video channel or podcast | RSS feed, `yt-dlp --flat-playlist -J URL` if installed, public episode pages | View counts are lifetime, not this period. RSS may list only recent items |
| Public figure, team, book, film, place, topic | Wikipedia and Wikidata, official site, league or box office tables; Wikimedia pageviews API for attention by day | Pageviews measure curiosity, not popularity |
| Local file (CSV, JSON, XLSX, SQLite) | Row count, columns, date range, nulls, distinct values, then aggregate | Duplicates, mixed time zones, test rows |
| Personal export (Spotify, health, bank, chat, reading) | Unzip into its own folder; find the file with timestamps | Private: compute locally, and never put its contents in a web search |
| Connected app (Linear, Drive, Figma, calendar, mail) | The app's tools already in this session; list with date filters and page to the end | Results are limited to what this user can see. Say so |
| Local folder | File dates, types, sizes; `git log` if it is a repo | Copying resets file dates |
| Claude usage | The [claude-wrapped](https://github.com/nateherkai/claude-wrapped) skill does this better | Sessions older than 30 days may be gone |

When the inventory comes back thin, widen the period first, then add context from the web, then make a shorter story. Eight good slides beat sixteen padded ones.
