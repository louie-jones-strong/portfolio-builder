# My Portfolio

A starter portfolio for [Portfolio Builder](https://github.com/louie-jones-strong/portfolio-builder).

## Getting Started

1. Copy this folder to a new location and rename it.
2. Edit the files in `config/` with your own details:
   - `Site.json`: site name, host URL, contact links and asset settings. `DefaultRole` names the role (a file in `config/roles/`) whose CV and pages are also built at the site root.
   - `Projects.json`: one entry per project, with all of its facts. Each entry with a `PagePath` gets its own page. `BulletPoints` are the project's highlights, keyed by a stable id. A project's `Roles` sub-dict overrides descriptions and lists which bullet ids a role uses.
   - `Icons.json`: map skill names to Font Awesome classes.
   - `roles/<role-id>.json`: one file per role. `PrioritizedProjects` is a priority-ordered list of project keys shown for the role, and `ExcludedProjects` lists keys hidden from it. Every project must appear in exactly one of the two, or the build fails. The optional `ExcludedContactLinks` hides `ContactLinks` keys such as `ItchIo` for that role. Any extra keys are passed to the CV template as `CVConfig`.
3. Update the templates in `raw_docs/` (`projects/example-project.ejs`, `CV.ejs`) and the styles in `raw_docs/Public/css/`.
4. Install and build:

```bash
bun install
bun run build
```

The output is written to `docs/<role-id>/` for each role in `config/roles/`.

## Scripts

- `bun run build`: development build.
- `bun run build:clean`: removes `docs/` before building.
- `bun run build:release`: clean build with compressed output.

PDF generation for the CV requires Chrome or Chromium. Without it, the CV HTML is still generated.

A role is a `config/roles/<role-id>.json` file. To add one, copy an existing file, change the id in the filename and `JobTitle`, point `CVTemplate` at the EJS CV template to use and `HomeTemplate` at the EJS home page template (both paths relative to `raw_docs/`, for example `CV.ejs` and `Home.ejs`), then set `PrioritizedProjects` and `ExcludedProjects` so each project is listed once. Add `ExcludedContactLinks` (for example `["ItchIo"]`) to hide contact links for that role. The home page is built as `index.html` in the role's folder, and at the site root for the `DefaultRole`.
