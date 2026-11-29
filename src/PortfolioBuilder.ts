import { join } from "path";
import { rmSync, existsSync } from "fs";
import { TemplateRenderer } from "./TemplateRenderer";
import { AssetProcessor } from "./AssetProcessor";
import { TryMakeDir, RemoveExtension } from "./utils";
import { GenerateCV } from "./CVGenerator";
import { Logger } from "./logger";
import { GetRoleSiteConfig, type RoleBuildData } from "./ConfigProcessor";

type GenericRecord = Record<string, any>;

export interface PortfolioRole extends RoleBuildData {
	id: string;
}

export interface PortfolioConfig {
	isRelease: boolean;
	cleanBuild: boolean;
	compress: boolean;
	onlyCopyNew: boolean;
	pathToRoot: string;
	rawViewsFolder: string;
	outputViewsFolder: string;
	rawStaticFolder: string;
	outputStaticFolder: string;
	siteConfig: GenericRecord;
	iconsConfig: GenericRecord;
	roles: PortfolioRole[];
	logger: Logger;
}

export class PortfolioBuilder {
	private readonly config: PortfolioConfig;
	private readonly assetProcessor: AssetProcessor;

	constructor(config: PortfolioConfig) {
		this.config = config;

		this.assetProcessor = new AssetProcessor(
			config.compress,
			config.onlyCopyNew,
			config.pathToRoot,
			config.rawStaticFolder,
			config.siteConfig.AssetConfig,
			config.logger
		);
	}

	async Build(): Promise<void> {
		if (this.config.cleanBuild) {
			this.config.logger.info("Cleaning Output Folder...");
			const outputPath = join(this.config.pathToRoot, this.config.outputViewsFolder);
			if (existsSync(outputPath)) {
				rmSync(outputPath, { recursive: true });
			}
		}

		const outputPath = join(this.config.pathToRoot, this.config.outputViewsFolder);
		TryMakeDir(outputPath);

		// Build assets if static folder is not a subfolder of views
		if (!this.config.rawStaticFolder.includes(this.config.rawViewsFolder)) {
			this.BuildAssets();
		}

		for (const role of this.config.roles) {
			await this.BuildRole(role, role.id);

			if (role.id === this.config.siteConfig.DefaultRole) {
				await this.BuildRole(role, "");
			}
		}

		// Copy non-EJS files from views folder
		this.CopyNonEJSFiles();
	}

	private async BuildRole(role: PortfolioRole, outputSubfolder: string): Promise<void> {
		const roleOutputFolder = join(this.config.outputViewsFolder, outputSubfolder);
		this.config.logger.info(`Building role "${role.id}" to "${roleOutputFolder}"...`);

		if (this.config.siteConfig.ContactLinks?.CVDownloadAllowed) {
			await this.BuildCV(role, roleOutputFolder);
		}

		await this.BuildPages(role, outputSubfolder);
	}

	private async BuildCV(role: PortfolioRole, roleOutputFolder: string): Promise<void> {
		this.config.logger.info("Generating CV...");

		const cvHtmlPath = join(this.config.pathToRoot, roleOutputFolder, "CV.html");
		const cvPdfPath = join(this.config.pathToRoot, roleOutputFolder, "CV.pdf");
		const templatePath = join(this.config.pathToRoot, this.config.rawViewsFolder, role.cvTemplate);
		const cssSourcePath = join(
			this.config.pathToRoot,
			this.config.rawViewsFolder,
			"Public",
			"css",
			"Optional",
			"CV.css"
		);

		const roleSiteConfig = GetRoleSiteConfig(this.config.siteConfig, role.excludedContactLinks);

		await GenerateCV({
			cvConfig: role.cvConfig,
			projectConfig: role.projectConfig,
			siteConfig: roleSiteConfig,
			iconsConfig: this.config.iconsConfig,
			pathToRoot: this.config.pathToRoot,
			templatePath,
			cssSourcePath,
			htmlOutputPath: cvHtmlPath,
			pdfOutputPath: cvPdfPath,
			logger: this.config.logger,
		});
	}

	private BuildAssets(): void {
		this.config.logger.info("Building Assets...");

		const sourcePath = join(this.config.pathToRoot, this.config.rawStaticFolder);
		const outputPath = join(this.config.pathToRoot, this.config.outputStaticFolder);

		this.assetProcessor.HandleFolder(sourcePath, outputPath);
	}

	private async BuildPages(role: PortfolioRole, outputSubfolder: string): Promise<void> {
		this.config.logger.info("Building Pages...");

		const templateRenderer = new TemplateRenderer({
			isRelease: this.config.isRelease,
			compress: this.config.compress,
			pathToRoot: this.config.pathToRoot,
			rawViewsFolder: this.config.rawViewsFolder,
			outputViewsFolder: this.config.outputViewsFolder,
			outputSubfolder,
			siteConfig: GetRoleSiteConfig(this.config.siteConfig, role.excludedContactLinks),
			projectConfig: role.projectConfig,
			iconsConfig: this.config.iconsConfig,
			logger: this.config.logger,
		});

		// Build project pages
		for (const projectKey of Object.keys(role.projectConfig)) {
			const project = role.projectConfig[projectKey];
			const pagePath = project.PagePath;

			if (pagePath != null) {
				const pageData = { ProjectData: project };
				await templateRenderer.BuildPage(pagePath, pageData);
			}
		}

		// Build the role's home page as index.html
		const profileKey = role.cvConfig.ProfileKey as string;
		const homeData = { JobTitle: role.cvConfig.JobTitle, ProfileData: role.projectConfig[profileKey] };
		await templateRenderer.BuildPage(RemoveExtension(role.homeTemplate), homeData, "index");
	}

	private CopyNonEJSFiles(): void {
		this.config.logger.info("Copying Non-EJS Files...");

		const sourcePath = join(this.config.pathToRoot, this.config.rawViewsFolder);
		const outputPath = join(this.config.pathToRoot, this.config.outputViewsFolder);

		this.assetProcessor.HandleFolder(sourcePath, outputPath);
	}
}
