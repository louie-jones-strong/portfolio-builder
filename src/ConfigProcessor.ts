import { existsSync, readdirSync, readFileSync } from "fs";
import { basename, join } from "path";

type Timeline = {
	Name?: string | null;
	StartDate: string | null;
	EndDate: string | null;
};

export type BulletPointMap = Record<string, string>;

export type Bullet = {
	Id: string;
	Text: string;
};

export type RoleOverride = {
	QuickDescription?: string;
	FullDescription?: string;
	BulletPoints?: string[];
};

type Project<TBullets = BulletPointMap> = {
	Timelines: Timeline[];
	StartDate?: string | null;
	EndDate?: string | null;
	Duration?: string;
	Skills?: string[];
	PagePath?: string | null;
	BulletPoints?: TBullets;
	Roles?: Record<string, RoleOverride>;
	[key: string]: unknown;
};

export type ProjectConfig = Record<string, Project>;

export type ResolvedProjectConfig = Record<string, Project<Bullet[]>>;

export type RoleConfig = {
	JobTitle: string;
	CVTemplate: string;
	HomeTemplate: string;
	ProfileKey: string;
	PrioritizedProjects: string[];
	ExcludedProjects: string[];
	ExcludedContactLinks?: string[];
	[key: string]: unknown;
};

export type RoleBuildData = {
	projectConfig: ResolvedProjectConfig;
	cvConfig: Record<string, unknown>;
	cvTemplate: string;
	homeTemplate: string;
	excludedContactLinks: string[];
};

export type RoleDataFile = {
	Site: Record<string, any>;
	Icons: Record<string, any>;
	Projects: ResolvedProjectConfig;
	Role: Record<string, unknown>;
};

export function ReadRoleConfigs(rolesDir: string): { roleId: string; config: unknown }[] {
	if (!existsSync(rolesDir)) {
		throw new Error(`Roles folder not found: ${rolesDir}`);
	}

	const roleFiles = readdirSync(rolesDir)
		.filter((fileName) => fileName.endsWith(".json"))
		.sort();

	if (roleFiles.length === 0) {
		throw new Error(`No role configs found in: ${rolesDir}`);
	}

	return roleFiles.map((fileName) => ({
		roleId: basename(fileName, ".json"),
		config: JSON.parse(readFileSync(join(rolesDir, fileName), "utf-8")),
	}));
}

export function BuildRoles(
	projectConfig: ProjectConfig,
	roleFiles: { roleId: string; config: unknown }[]
): (RoleBuildData & { id: string })[] {
	return roleFiles.map((role) => ({
		id: role.roleId,
		...BuildRoleConfig(projectConfig, role.config as RoleConfig, role.roleId),
	}));
}

export function GetRoleBulletMap(project: Project, roleId: string): BulletPointMap {
	const bulletPoints = project.BulletPoints ?? {};
	const roleBulletIds = project.Roles?.[roleId]?.BulletPoints;
	if (roleBulletIds === undefined) {
		return bulletPoints;
	}

	return Object.fromEntries(
		roleBulletIds.filter((id) => Object.prototype.hasOwnProperty.call(bulletPoints, id)).map((id) => [id, bulletPoints[id]])
	);
}

function ToBullets(bulletMap: BulletPointMap): Bullet[] {
	return Object.entries(bulletMap).map(([id, text]) => ({ Id: id, Text: text }));
}

export function BuildRoleConfig(projectConfig: ProjectConfig, roleConfig: RoleConfig, roleId: string): RoleBuildData {
	const projects: ResolvedProjectConfig = {};
	const { CVTemplate, HomeTemplate, ExcludedContactLinks = [], ...cvConfig } = roleConfig;

	for (const projectKey of roleConfig.PrioritizedProjects) {
		const fullProject = structuredClone(projectConfig[projectKey]);
		const { Roles, ...project } = fullProject;
		const override = Roles?.[roleId] ?? {};

		if (override.QuickDescription !== undefined) {
			project.QuickDescription = override.QuickDescription;
		}
		if (override.FullDescription !== undefined) {
			project.FullDescription = override.FullDescription;
		}

		projects[projectKey] = { ...project, BulletPoints: ToBullets(GetRoleBulletMap(fullProject, roleId)) };
	}

	PostProcessProjectConfig(projects);

	return {
		projectConfig: projects,
		cvConfig,
		cvTemplate: CVTemplate,
		homeTemplate: HomeTemplate,
		excludedContactLinks: ExcludedContactLinks,
	};
}

// Returns a copy of the site config without the links a role excludes; the shared config is not changed.
export function GetRoleSiteConfig(siteConfig: Record<string, any>, excludedContactLinks: string[]): Record<string, any> {
	if (siteConfig.ContactLinks === undefined || excludedContactLinks.length === 0) {
		return siteConfig;
	}

	const contactLinks = { ...siteConfig.ContactLinks };
	for (const linkKey of excludedContactLinks) {
		delete contactLinks[linkKey];
	}

	return { ...siteConfig, ContactLinks: contactLinks };
}

// Everything a role's build needs, saved as RoleData.json so the output can be inspected or reused.
export function BuildRoleData(
	siteConfig: Record<string, any>,
	iconsConfig: Record<string, any>,
	role: RoleBuildData
): RoleDataFile {
	return {
		Site: GetRoleSiteConfig(siteConfig, role.excludedContactLinks),
		Icons: iconsConfig,
		Projects: role.projectConfig,
		Role: { ...role.cvConfig, CVTemplate: role.cvTemplate, HomeTemplate: role.homeTemplate },
	};
}

export function PostProcessProjectConfig(projectConfig: ResolvedProjectConfig): void {
	for (const projectKey of Object.keys(projectConfig)) {
		const project = projectConfig[projectKey];
		AddProjectStartEndDates(project);
		AddProjectDuration(project);
	}
}

function AddProjectStartEndDates(project: Project<unknown>): void {
	let startDate = null;
	let endDate = null;
	let startDateStr: string | null = null;
	let endDateStr: string | null = null;

	for (const timeline of project.Timelines) {
		let timelineStartDate = new Date(timeline.StartDate!);
		let timelineEndDate = new Date(timeline.EndDate!);

		if (timeline.EndDate === "Current") {
			timelineEndDate = new Date();
			endDate = new Date();
			endDateStr = "Current";
		}

		if (Number.isNaN(timelineStartDate.getTime()) || Number.isNaN(timelineEndDate.getTime())) {
			continue;
		}

		if (timeline.StartDate != null) {
			if (startDate == null || timelineStartDate < startDate) {
				startDate = timelineStartDate;
				startDateStr = timeline.StartDate;
			}

			if (endDate == null || (timelineStartDate > endDate && endDateStr !== "Current")) {
				endDate = timelineStartDate;
				endDateStr = timeline.StartDate;
			}
		}

		if (timeline.EndDate != null && (endDate == null || (timelineEndDate > endDate && endDateStr !== "Current"))) {
			endDate = timelineStartDate;
			endDateStr = timeline.EndDate;
		}
	}

	project.StartDate = startDateStr;
	project.EndDate = endDateStr;
}

function AddProjectDuration(project: Project<unknown>): void {
	let duration: number | null = null;

	for (const timeline of project.Timelines) {
		let timelineStartDate = new Date(timeline.StartDate!);
		let timelineEndDate = new Date(timeline.EndDate!);

		if (timeline.EndDate === "Current") {
			timelineEndDate = new Date();
		}

		if (Number.isNaN(timelineStartDate.getTime()) || Number.isNaN(timelineEndDate.getTime())) {
			continue;
		}

		const timelineDuration = timelineEndDate.getTime() - timelineStartDate.getTime();

		if (timelineDuration <= 0) {
			continue;
		}

		if (duration == null) {
			duration = 0;
		}

		duration += timelineDuration;
	}

	if (duration == null) {
		let startDate = new Date(project.StartDate!);
		let endDate = new Date(project.EndDate!);

		if (project.EndDate === "Current") {
			endDate = new Date();
		}

		if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
			return;
		}

		duration = endDate.getTime() - startDate.getTime();
	}

	if (duration <= 0) {
		return;
	}

	project.Duration = FormatDurationStr(duration);
}

function FormatDurationStr(duration: number): string {
	let days = duration / (1000 * 60 * 60 * 24);
	let weeks = days / 7;
	let months = days / 30;
	let years = days / 365;

	years = Math.round(years * 2) / 2;
	months = Math.round(months);
	weeks = Math.round(weeks);
	days = Math.round(days);

	if (years === 1) return years + " Year";
	if (years >= 1) return years + " Years";
	if (months === 1) return months + " Month";
	if (months >= 1) return months + " Months";
	if (weeks === 1) return weeks + " Week";
	if (weeks >= 1) return weeks + " Weeks";
	if (days === 1) return days + " Day";
	return days + " Days";
}
