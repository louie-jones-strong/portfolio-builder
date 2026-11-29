import { expect, test, describe, beforeEach } from "bun:test";
import { join } from "path";
import { PortfolioBuilder } from "./PortfolioBuilder";
import { Logger } from "./logger";

describe("PortfolioBuilder - Integration Tests", () => {
	let logger: Logger;
	let testProjectRoot: string;

	beforeEach(() => {
		logger = new Logger({ consoleMinLevel: "warn" });
		// Use the example directory as the test project
		testProjectRoot = join(import.meta.dir, "..", "example");
	});

	test("can be instantiated with valid configuration", () => {
		const siteConfig = {
			Raw_ViewsFolder: "raw_docs",
			Output_ViewsFolder: "docs",
			Raw_StaticFolder: "raw_docs/Public",
			Output_StaticFolder: "docs/Public",
			AssetConfig: {
				ProcessImages: true,
				CompressImages: false,
			},
		};

		const builder = new PortfolioBuilder({
			isRelease: false,
			cleanBuild: false,
			compress: false,
			onlyCopyNew: false,
			pathToRoot: testProjectRoot,
			rawViewsFolder: siteConfig.Raw_ViewsFolder,
			outputViewsFolder: siteConfig.Output_ViewsFolder,
			rawStaticFolder: siteConfig.Raw_StaticFolder,
			outputStaticFolder: siteConfig.Output_StaticFolder,
			siteConfig,
			iconsConfig: {},
			roles: [],
			logger,
		});

		expect(builder).toBeDefined();
	});
});
