# Testing Guide

This project includes comprehensive unit tests and integration tests to ensure the portfolio builder works correctly.

## Running Tests

### Unit Tests
Run all unit tests:
```bash
bun test
```

### Integration Tests
Build and verify the example project:
```bash
bun run test:integration
```

This test:
1. Loads configuration from the example project
2. Builds the portfolio website
3. Verifies the output directory structure is correct
4. Confirms generated files exist (HTML pages, CV, etc.)

### Type Checking
Run TypeScript type checking:
```bash
bun run typecheck
```

### Full Pre-publish Checks
Run all checks (typecheck + unit tests + integration tests):
```bash
bun run prepublishOnly
```

## Test Structure

### Unit Tests
- **[logger.test.ts](src/logger.test.ts)** - Tests the Logger class
  - Log level filtering
  - File and console output
  - JSON formatting
  
- **[utils.test.ts](src/utils.test.ts)** - Tests utility functions
  - `TryMakeDir()` - Directory creation
  - `RemoveExtension()` - File path manipulation
  - `MakePathRelative()` - Path utilities

- **[PortfolioBuilder.test.ts](src/PortfolioBuilder.test.ts)** - Tests the main builder class
  - Configuration validation
  - Builder instantiation

### Integration Tests
- **[integration-test.ts](integration-test.ts)** - Full end-to-end test
  - Builds the example project
  - Generates HTML pages from EJS templates
  - Processes assets
  - Generates CV (HTML and PDF if Chrome/Chromium available)
  - Verifies output directory structure

## CI/CD

The GitHub Actions workflow (`.github/workflows/ci.yml`) runs:
1. TypeScript type checking
2. Unit tests
3. Integration test (builds example project)
4. Auto-publishes to GitHub Packages on merge to main

## Expected Outputs

When the integration test runs successfully, the example project output includes:
- `docs/` - Main output directory
  - `CV.html` - Curriculum Vitae (if CV.json provided)
  - `CV.pdf` - PDF version of CV (if Chrome/Chromium available)
  - `projects/example-project.html` - Generated project page
  - `Public/` - Processed static assets (CSS, images, etc.)
