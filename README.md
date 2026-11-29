# Portfolio Builder

⚡ Fast CLI tool for building static portfolio websites from EJS templates, powered by [Bun](https://bun.sh).

## Features

- 🚀 **Lightning Fast** - Uses Bun for native TypeScript execution
- 📦 **Asset Processing** - Automatic image optimization, SCSS compilation
- 🎨 **Template Engine** - EJS templates with flexible data binding
- 📄 **CV Generation** - Generate HTML and PDF CVs from templates
- 🧹 **Clean Builds** - Smart incremental and clean build modes
- 🗜️ **Compression** - Optional HTML/CSS/JS minification

## Prerequisites

- [Bun](https://bun.sh) >= 1.0.0
- Chrome/Chromium (for PDF generation)

## Installation
```bash
# Using Bun
bun add @louie-jones-strong/portfolio-builder

# Using npm
npm install @louie-jones-strong/portfolio-builder
```

Then use the CLI:
```bash
bunx portfolio-builder
```

By default, the build process runs prose linting before generating files.

- If your project has `.textlintrc.json` and/or `.vale.ini`, those local configs are used.
- Otherwise, the package falls back to built-in default configs shipped with `portfolio-builder`.

Use `--skip-lint` to bypass lint checks for a run.

### Lint Overrides In Your Project

You can define lint behavior in your project at:

`/.portfolio-builder/lint-overrides.json`

Supported keys:

- `textlintEnabled` (boolean)
- `textlintConfigPath` (string, absolute or project-relative)
- `textlintIgnorePath` (string, absolute or project-relative)
- `textlintTarget` (string, glob passed to Textlint)
- `valeEnabled` (boolean)
- `valeConfigPath` (string, absolute or project-relative)
- `valeTarget` (string, path/glob passed to Vale)

Example: do not lint `.md` files in the project root

1. Create `.portfolio-builder/lint-overrides.json`:

```json
{
  "textlintIgnorePath": ".portfolio-builder/.textlintignore",
  "valeTarget": "docs"
}
```

2. Create `.portfolio-builder/.textlintignore`:

```text
/*.md
```

Notes:

- `/*.md` excludes only Markdown files at the repository root for Textlint.
- `valeTarget: "docs"` tells Vale to lint only the `docs` folder, so root `.md` files are not linted by Vale.


## Starter Project

To start a new portfolio, copy the [starter-portfolio/](starter-portfolio/) folder and follow its readme. It contains example config files, templates and styles that match the structure below.

## Project Structure

Your portfolio project should have this structure:

```
your-portfolio/
├── config/              # Configuration files
│   ├── Site.json       # Site settings (required)
│   ├── Projects.json   # Project data, incl. BulletPoints and per-role Roles overrides (required)
│   ├── Icons.json      # Icon mappings (required)
│   └── roles/          # One JSON file per role (CV and project filtering rules)
│       └── software-engineer.json
├── raw_docs/           # Source templates
│   ├── index.ejs
│   ├── CV.ejs          # If using CV generation
│   └── Public/         # Static assets
│       ├── css/
│       ├── js/
│       └── Assets/
├── docs/               # Build output (generated, one subfolder per role)
│   ├── <role-id>/      # e.g. software-engineer/CV.html, CV.pdf, projects/*.html
│   └── Public/         # Shared static assets
└── build-tools/        # This tool (portfolio-builder)
```

## Configuration

### Site.json

```json
{
  "Raw_ViewsFolder": "raw_docs",
  "Output_ViewsFolder": "docs",
  "Raw_StaticFolder": "raw_docs/Public",
  "Output_StaticFolder": "docs/Public",
  "HostURL": "https://your-site.com/",
  "ContactLinks": {
    "CVDownloadAllowed": true,
    "Email": "you@example.com"
  },
  "AssetConfig": {
    "ImageConfig": {
      "HorizontalResolutionsGroups": [128, 256, 512, 1024],
      "OutputFormats": ["webp", "png"]
    },
    "VideoConfig": {
      "HorizontalResolutionsGroups": [1024],
      "OutputFormats": ["mp4"]
    },
    "NoCopyFolders": ["css/Shared"]
  }
}
```

### Projects.json

```json
{
  "Project1": {
    "Title": "My Project",
    "PagePath": "projects/my-project",
    "Thumbnail": "Public/Assets/project/thumb",
    "QuickDescription": "A cool project",
    "Timelines": [
      {
        "StartDate": "2024-01-01",
        "EndDate": "Current"
      }
    ],
    "Skills": ["TypeScript", "Bun"],
    "Links": {}
  }
}
```

### Icons.json

```json
{
  "GitHub": {
    "IconPath": "Public/Assets/Icons/github",
    "Label": "GitHub",
    "ClassList": "fab fa-github"
  },
  "LinkedIn": {
    "IconPath": "Public/Assets/Icons/linkedin",
    "Label": "LinkedIn",
    "ClassList": "fab fa-linkedin"
  },
  "TypeScript": {
    "IconPath": "Public/Assets/Icons/typescript",
    "Label": "TypeScript",
    "ClassList": "fab fa-js"
  }
}
```

### Validation

Each config file is checked against its JSON Schema in [schemas/](schemas/) (`Site.schema.json`, `Projects.schema.json`, `Icons.schema.json`, `Role.schema.json`) before the build starts. Role files are also checked against the projects: every project must be in exactly one of a role's `PrioritizedProjects` or `ExcludedProjects`, and each listed project key must exist. If a file doesn't match, a warning is logged with every problem and its path, for example `Projects.json /ExampleProject must have required property 'Timelines'`, and the build continues. Reference errors (such as a project missing from a role's `PrioritizedProjects` and `ExcludedProjects`, or an unknown project key) still stop the build. Unknown keys in `Projects.json` and the other config files are rejected; role files accept extra keys, which are passed to the CV template. A role's optional `ExcludedContactLinks` hides the listed `ContactLinks` keys (for example `ItchIo`) from that role's pages and CV, and the build copies `Site.json` with those links removed for that role only.


## How It Works

1. **Loads Configuration** - Reads your config files and every role in `roles/`
2. **Post-processes Data** - Calculates project durations, dates, etc.
3. **Builds Each Role** - Resolves the role's projects, skills and bullets, saves them as `RoleData.json`, then generates its CV and project pages from that data into `docs/<role-id>/`
4. **Processes Assets** - Optimizes images, compiles SCSS, copies shared files
5. **Renders Templates** - Converts EJS to HTML with your data
6. **Copies Static Files** - Handles robots.txt, etc.

## EJS Templates

Your EJS templates have access to:

```javascript
{
  RoleData: object,  // The role's RoleData.json: { Site, Icons, Projects, Role }
  IsRelease: boolean,
  PageName: string,
  PageParent: string,
  PathToRoot: string,  // Relative path to root "../../../"
  CurrentDate: string,
  ProjectData: object  // When rendering project pages
}
```

Example template:

```ejs
<!DOCTYPE html>
<html>
<head>
  <title><%= ProjectData.Title %></title>
  <link rel="stylesheet" href="<%= PathToRoot %>Public/css/style.css">
</head>
<body>
  <h1><%= ProjectData.Title %></h1>
  <p><%= ProjectData.QuickDescription %></p>
</body>
</html>
```

## Prose Linting

Use these commands to lint documentation and prose:

```bash
# Run Textlint against Markdown and text files
bun run lint:text

# Run Vale checks in this repository
bun run lint:prose

# Run both linters
bun run lint:docs
```

Notes:

- Project-level Textlint config: [.textlintrc.json](.textlintrc.json)
- Project-level Vale config: [.vale.ini](.vale.ini)
- Built-in fallback configs are under [lint-config/.textlintrc.json](lint-config/.textlintrc.json) and [lint-config/.vale.ini](lint-config/.vale.ini)