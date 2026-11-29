#!/usr/bin/env bun

/**
 * Integration test: Builds the example project and verifies the output
 */
import { existsSync, readFileSync, rmSync } from "fs";
import { join } from "path";
import { PortfolioBuilder } from "./src/PortfolioBuilder";
import { ValidateRoles } from "./src/ConfigValidator";
import { BuildRoles, ReadRoleConfigs } from "./src/ConfigProcessor";
import { Logger } from "./src/logger";

const logger = new Logger({ consoleMinLevel: "info", fileMinLevel: "debug" });

async function main() {
	const examplePath = join(import.meta.dir, "example");
	const outputPath = join(examplePath, "docs");

	// Clean previous build
	if (existsSync(outputPath)) {
		logger.info("Cleaning previous build output...");
		rmSync(outputPath, { recursive: true });
	}

	logger.info("Loading example configuration...");

	// Load config files
	const siteConfigPath = join(examplePath, "config", "Site.json");
	const projectConfigPath = join(examplePath, "config", "Projects.json");
	const iconsConfigPath = join(examplePath, "config", "Icons.json");
	const rolesPath = join(examplePath, "config", "roles");

	if (!existsSync(siteConfigPath)) {
		logger.error(`Site.json not found at ${siteConfigPath}`);
		process.exit(1);
	}

	const siteConfig = JSON.parse(readFileSync(siteConfigPath, "utf-8"));
	const projectConfig = JSON.parse(readFileSync(projectConfigPath, "utf-8"));
	const iconsConfig = JSON.parse(readFileSync(iconsConfigPath, "utf-8"));

	const roleFiles = ReadRoleConfigs(rolesPath);
	const roleErrors = ValidateRoles(projectConfig, roleFiles, siteConfig.DefaultRole);
	if (roleErrors.length > 0) {
		logger.error(`Example role configs failed validation:\n${roleErrors.join("\n")}`);
		process.exit(1);
	}
	const roles = BuildRoles(projectConfig, roleFiles);

	logger.info(`Loaded configuration from ${examplePath}`);
	logger.info(`Projects found: ${Object.keys(projectConfig).length}`);
	logger.info(`Roles found: ${roles.map((role) => role.id).join(", ")}`);

	// Create builder
	const builder = new PortfolioBuilder({
		isRelease: false,
		cleanBuild: true,
		compress: false,
		onlyCopyNew: false,
		pathToRoot: examplePath,
		rawViewsFolder: siteConfig.Raw_ViewsFolder,
		outputViewsFolder: siteConfig.Output_ViewsFolder,
		rawStaticFolder: siteConfig.Raw_StaticFolder,
		outputStaticFolder: siteConfig.Output_StaticFolder,
		siteConfig,
		iconsConfig,
		roles,
		logger,
	});

	// Build
	const startTime = performance.now();
	try {
		await builder.Build();
		const endTime = performance.now();
		const duration = ((endTime - startTime) / 1000).toFixed(2);

		if (existsSync(outputPath)) {
			logger.info(`✓ Build completed successfully in ${duration}s`);
			logger.info(`✓ Output directory created at ${outputPath}`);
			process.exit(0);
		} else {
			logger.error(`✗ Build failed: output directory not created`);
			process.exit(1);
		}
	} catch (error) {
		const endTime = performance.now();
		const duration = ((endTime - startTime) / 1000).toFixed(2);
		logger.error(`✗ Build failed after ${duration}s:`, error);
		process.exit(1);
	}
}

main();
