import { expect, test, describe, beforeEach, afterEach } from "bun:test";
import { join } from "path";
import { existsSync, rmSync, readFileSync } from "fs";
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

		const projectConfig = {};

		const iconsConfig = {};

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
			projectConfig,
			iconsConfig,
			logger,
		});

		expect(builder).toBeDefined();
	});

	test("handles missing CV config gracefully", () => {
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

		const projectConfig = {};

		const iconsConfig = {};

		expect(() => {
			new PortfolioBuilder({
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
				projectConfig,
				iconsConfig,
				logger,
			});
		}).not.toThrow();
	});

	test("config accepts optional CV config", () => {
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

		const projectConfig = {};

		const iconsConfig = {};

		const cvConfig = {
			Name: "Test User",
			Email: "test@example.com",
		};

		expect(() => {
			new PortfolioBuilder({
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
				projectConfig,
				iconsConfig,
				cvConfig,
				logger,
			});
		}).not.toThrow();
	});
});
