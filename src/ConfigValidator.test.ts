import { expect, test, describe } from "bun:test";
import { readFileSync } from "fs";
import { join } from "path";
import { ValidateConfig, type ConfigFileName } from "./ConfigValidator";

const exampleConfigDir = join(import.meta.dir, "..", "example", "config");

function loadExample(fileName: ConfigFileName): unknown {
	return JSON.parse(readFileSync(join(exampleConfigDir, fileName), "utf-8"));
}

describe("ConfigValidator", () => {
	test("example configs are valid", () => {
		const fileNames: ConfigFileName[] = ["Site.json", "Projects.json", "Icons.json", "CV.json"];
		for (const fileName of fileNames) {
			expect(ValidateConfig(fileName, loadExample(fileName))).toEqual([]);
		}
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
				Timelines: [{ StartDate: null, EndDate: null }],
			},
		};

		expect(ValidateConfig("Projects.json", projects)).toEqual([]);
	});
});
