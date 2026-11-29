import { expect, test, describe } from "bun:test";
import { readFileSync, readdirSync } from "fs";
import { join } from "path";
import { ValidateConfig, ValidateRoleSchemas, ValidateRoles, type ConfigFileName, type RoleFile } from "./ConfigValidator";

const exampleConfigDir = join(import.meta.dir, "..", "example", "config");

function loadExample(fileName: ConfigFileName): unknown {
	return JSON.parse(readFileSync(join(exampleConfigDir, fileName), "utf-8"));
}

function loadExampleRoles(): RoleFile[] {
	const rolesDir = join(exampleConfigDir, "roles");
	return readdirSync(rolesDir).map((fileName) => ({
		roleId: fileName.replace(/\.json$/, ""),
		config: JSON.parse(readFileSync(join(rolesDir, fileName), "utf-8")),
	}));
}

describe("ConfigValidator", () => {
	test("example configs are valid", () => {
		const fileNames: ConfigFileName[] = ["Site.json", "Projects.json", "Icons.json"];
		for (const fileName of fileNames) {
			expect(ValidateConfig(fileName, loadExample(fileName))).toEqual([]);
		}
		expect(ValidateRoles(loadExample("Projects.json") as any, loadExampleRoles())).toEqual([]);
	});

	test("reports missing required Site folder settings", () => {
		const site = loadExample("Site.json") as Record<string, unknown>;
		delete site.Output_ViewsFolder;

		const errors = ValidateConfig("Site.json", site);
		expect(errors.length).toBe(1);
		expect(errors[0]).toContain("Output_ViewsFolder");
	});

	test("reports wrong types with the path to the bad value", () => {
		const projects = {
			Project1: {
				Title: "My Project",
				QuickDescription: "A project",
				PagePath: "projects/my-project",
				Timelines: [{ StartDate: "2024-01-01", EndDate: 2024 }],
			},
		};

		const errors = ValidateConfig("Projects.json", projects);
		expect(errors.length).toBeGreaterThan(0);
		expect(errors[0]).toContain("/Project1/Timelines/0/EndDate");
	});

	test("rejects non-string icon values", () => {
		const errors = ValidateConfig("Icons.json", { GitHub: 42 });
		expect(errors.length).toBeGreaterThan(0);
		expect(errors[0]).toContain("/GitHub");
	});

	test("allows null timeline dates and extra project fields", () => {
		const projects = {
			Project1: {
				Title: "My Project",
				QuickDescription: "A project",
				PagePath: "projects/my-project",
				Thumbnail: "Public/Assets/project/thumb",
				Timelines: [
					{ Name: "Junior", StartDate: null, EndDate: null },
					{ StartDate: null, EndDate: null },
				],
			},
		};

		expect(ValidateConfig("Projects.json", projects)).toEqual([]);
	});

	describe("role validation", () => {
		const projects = () => loadExample("Projects.json") as any;
		const role = (overrides: Record<string, unknown> = {}): RoleFile => ({
			roleId: "software-engineer",
			config: {
				JobTitle: "Software Engineer",
				CVTemplate: "CV.ejs",
				HomeTemplate: "Home.ejs",
				ProfileKey: "ExampleProject",
				PrioritizedProjects: ["ExampleProject"],
				ExcludedProjects: [],
				...overrides,
			},
		});

		test("reports a project that is neither included nor excluded", () => {
			const p = projects();
			p.Second = { Title: "Second", QuickDescription: "x", PagePath: "projects/second", Timelines: [] };

			const errors = ValidateRoles(p, [role()]);
			expect(errors.some((error) => error.includes('"Second" must be listed'))).toBe(true);
		});

		test("reports a ProfileKey that is not in PrioritizedProjects", () => {
			const errors = ValidateRoles(projects(), [role({ ProfileKey: "Other", PrioritizedProjects: [] })]);
			expect(errors.some((error) => error.includes('ProfileKey "Other" must be included'))).toBe(true);
		});

		test("reports role overrides that have no matching role file", () => {
			const p = projects();
			p.ExampleProject.Roles["data-analyst"] = { QuickDescription: "x" };

			const errors = ValidateRoles(p, [role()]);
			expect(errors.some((error) => error.includes('"data-analyst"'))).toBe(true);
		});

		test("reports role bullet overrides that name unknown bullet ids", () => {
			const p = projects();
			p.ExampleProject.Roles["software-engineer"] = { BulletPoints: ["does-not-exist"] };

			const errors = ValidateRoles(p, [role()]);
			expect(errors.some((error) => error.includes('bullet "does-not-exist"'))).toBe(true);
		});

		test("reports a DefaultRole that has no role file", () => {
			const errors = ValidateRoles(projects(), [role()], "technical-writer");
			expect(errors.some((error) => error.includes('DefaultRole "technical-writer"'))).toBe(true);
		});

		test("schema-invalid role files warn without blocking reference checks", () => {
			const broken: RoleFile = { roleId: "broken", config: { JobTitle: "Broken" } };

			expect(ValidateRoleSchemas([broken]).length).toBeGreaterThan(0);
			const p = projects();
			delete p.ExampleProject.Roles["technical-writer"];
			expect(ValidateRoles(p, [broken])).toEqual([]);
		});
	});
});
