import { expect, test, describe } from "bun:test";
import { BuildRoleConfig, BuildRoleData, GetRoleSiteConfig, type ProjectConfig, type RoleConfig } from "./ConfigProcessor";

function makeProjects(): ProjectConfig {
	return {
		Alpha: {
			Title: "Alpha",
			QuickDescription: "Base quick",
			FullDescription: "Base full",
			Timelines: [{ StartDate: "2024-01-01", EndDate: "2024-06-30" }],
			Skills: ["TypeScript", "Bun"],
			BulletPoints: {
				one: "First",
				two: "Second",
				three: "Third",
			},
			Roles: {
				writer: {
					QuickDescription: "Writer quick",
					BulletPoints: ["three", "two"],
				},
			},
		},
	};
}

describe("BuildRoleConfig", () => {
	test("applies role overrides and keeps PrioritizedProjects order in cvConfig", () => {
		const role: RoleConfig = {
			JobTitle: "Writer",
			CVTemplate: "CV.ejs",
			HomeTemplate: "Home.ejs",
			ProfileKey: "Alpha",
			PrioritizedProjects: ["Alpha"],
			ExcludedProjects: [],
			Headline: "Custom headline",
		};

		const { projectConfig, cvConfig, cvTemplate, homeTemplate } = BuildRoleConfig(makeProjects(), role, "writer");
		const alpha = projectConfig.Alpha;

		expect(cvTemplate).toBe("CV.ejs");
		expect(homeTemplate).toBe("Home.ejs");

		expect(alpha.QuickDescription).toBe("Writer quick");
		expect(alpha.FullDescription).toBe("Base full");
		expect(alpha.BulletPoints).toEqual([
			{ Id: "three", Text: "Third" },
			{ Id: "two", Text: "Second" },
		]);
		expect(alpha.Skills).toEqual(["TypeScript", "Bun"]);
		expect(alpha.Roles).toBeUndefined();
		expect(cvConfig.PrioritizedProjects).toEqual(["Alpha"]);
		expect(cvConfig.Headline).toBe("Custom headline");
	});

	test("does not mutate the shared project config between roles", () => {
		const projects = makeProjects();
		const role: RoleConfig = {
			JobTitle: "Engineer",
			CVTemplate: "CV.ejs",
			HomeTemplate: "Home.ejs",
			ProfileKey: "Alpha",
			PrioritizedProjects: ["Alpha"],
			ExcludedProjects: [],
		};

		BuildRoleConfig(projects, role, "writer");
		const { projectConfig } = BuildRoleConfig(projects, role, "engineer");

		expect(projectConfig.Alpha.QuickDescription).toBe("Base quick");
		expect(projectConfig.Alpha.BulletPoints?.map((bullet) => bullet.Id)).toEqual(["one", "two", "three"]);
		expect(projects.Alpha.Roles).toBeDefined();
		expect(projects.Alpha.StartDate).toBeUndefined();
	});

	test("keeps ExcludedContactLinks out of cvConfig and hides those links only in the role site config", () => {
		const siteConfig = { ContactLinks: { GitHub: "https://github.com/x", ItchIo: "https://x.itch.io" } };
		const role: RoleConfig = {
			JobTitle: "Engineer",
			CVTemplate: "CV.ejs",
			HomeTemplate: "Home.ejs",
			ProfileKey: "Alpha",
			PrioritizedProjects: ["Alpha"],
			ExcludedProjects: [],
			ExcludedContactLinks: ["ItchIo"],
		};

		const { cvConfig, excludedContactLinks } = BuildRoleConfig(makeProjects(), role, "engineer");
		const roleSiteConfig = GetRoleSiteConfig(siteConfig, excludedContactLinks);

		expect(cvConfig.ExcludedContactLinks).toBeUndefined();
		expect(roleSiteConfig.ContactLinks).toEqual({ GitHub: "https://github.com/x" });
		expect(siteConfig.ContactLinks.ItchIo).toBe("https://x.itch.io");
	});

	test("BuildRoleData holds the role's site, prioritized projects, icons and role data", () => {
		const projects = makeProjects();
		projects.Hidden = { Title: "Hidden", Timelines: [] };
		const role: RoleConfig = {
			JobTitle: "Engineer",
			CVTemplate: "CV.ejs",
			HomeTemplate: "Home.ejs",
			ProfileKey: "Alpha",
			PrioritizedProjects: ["Alpha"],
			ExcludedProjects: ["Hidden"],
			ExcludedContactLinks: ["ItchIo"],
		};
		const siteConfig = { HostURL: "https://example.com/", ContactLinks: { GitHub: "https://github.com/x", ItchIo: "https://x.itch.io" } };
		const icons = { GitHub: { Label: "GitHub" } };

		const roleData = BuildRoleData(siteConfig, icons, BuildRoleConfig(projects, role, "engineer"));

		expect(Object.keys(roleData.Projects)).toEqual(["Alpha"]);
		expect(roleData.Site.ContactLinks).toEqual({ GitHub: "https://github.com/x" });
		expect(roleData.Site.HostURL).toBe("https://example.com/");
		expect(roleData.Icons).toEqual(icons);
		expect(roleData.Role.JobTitle).toBe("Engineer");
		expect(roleData.Role.CVTemplate).toBe("CV.ejs");
		expect(roleData.Role.ExcludedContactLinks).toBeUndefined();
	});
});
