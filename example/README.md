# My Portfolio

A starter portfolio for [Portfolio Builder](https://github.com/louie-jones-strong/portfolio-builder).

## Getting Started

1. Copy this folder to a new location and rename it.
2. Edit the files in `config/` with your own details:
   - `Site.json`: site name, host URL, contact links and asset settings.
   - `Projects.json`: one entry per project. Each entry with a `PagePath` gets its own page.
   - `Icons.json`: map skill names to Font Awesome classes.
   - `CV.json`: CV content. Delete this file to disable CV generation.
3. Update the templates in `raw_docs/` (`projects/example-project.ejs`, `CV.ejs`) and the styles in `raw_docs/Public/css/`.
4. Install and build:

```bash
bun install
bun run build
```

The output is written to `docs/`.

## Scripts

- `bun run build`: development build.
- `bun run build:clean`: removes `docs/` before building.
- `bun run build:release`: clean build with compressed output.

PDF generation for the CV requires Chrome or Chromium. Without it, the CV HTML is still generated.
