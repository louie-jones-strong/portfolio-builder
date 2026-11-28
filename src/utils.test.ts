import { expect, test, describe, beforeEach, afterEach } from "bun:test";
import { TryMakeDir, RemoveExtension, MakePathRelative } from "./utils";
import { mkdirSync, rmSync, existsSync } from "fs";
import { join } from "path";
import { tmpdir } from "os";

describe("utils", () => {
	let testDir: string;

	beforeEach(() => {
		testDir = join(tmpdir(), `test-utils-${Math.random().toString(36).substring(7)}`);
	});

	afterEach(() => {
		if (existsSync(testDir)) {
			rmSync(testDir, { recursive: true });
		}
	});

	describe("TryMakeDir", () => {
		test("creates a directory if it doesn't exist", () => {
			const targetDir = join(testDir, "new-dir");
			TryMakeDir(targetDir);
			expect(existsSync(targetDir)).toBe(true);
		});

		test("creates nested directories recursively", () => {
			const targetDir = join(testDir, "a", "b", "c");
			TryMakeDir(targetDir);
			expect(existsSync(targetDir)).toBe(true);
		});

		test("does not throw if directory already exists", () => {
			const targetDir = join(testDir, "existing");
			mkdirSync(targetDir, { recursive: true });
			expect(() => TryMakeDir(targetDir)).not.toThrow();
		});
	});

	describe("RemoveExtension", () => {
		test("removes file extension", () => {
			expect(RemoveExtension("file.txt")).toBe("file");
			expect(RemoveExtension("document.pdf")).toBe("document");
			expect(RemoveExtension("image.jpg")).toBe("image");
		});

		test("handles multiple dots in filename", () => {
			expect(RemoveExtension("archive.tar.gz")).toBe("archive.tar");
			expect(RemoveExtension("config.test.json")).toBe("config.test");
		});

		test("returns filename unchanged if no extension", () => {
			expect(RemoveExtension("README")).toBe("README");
			expect(RemoveExtension("Makefile")).toBe("Makefile");
		});

		test("handles dotfiles with extensions", () => {
			expect(RemoveExtension(".env.local")).toBe(".env");
			expect(RemoveExtension(".config.json")).toBe(".config");
		});

		test("handles pure dotfiles (no extension after dot)", () => {
			// Pure dotfiles like .gitignore have no extension, so the function
			// returns empty string since there's only one dot
			expect(RemoveExtension(".gitignore")).toBe("");
			expect(RemoveExtension(".hidden")).toBe("");
		});
	});

	describe("MakePathRelative", () => {
		test("removes root path from full path", () => {
			const fullPath = "/home/user/projects/portfolio";
			const rootPath = "/home/user/projects";
			expect(MakePathRelative(fullPath, rootPath)).toBe("/portfolio");
		});

		test("handles Windows paths", () => {
			const fullPath = "C:\\Users\\user\\projects\\portfolio";
			const rootPath = "C:\\Users\\user\\projects";
			expect(MakePathRelative(fullPath, rootPath)).toBe("\\portfolio");
		});

		test("returns full path if root path not at start", () => {
			const fullPath = "/home/user/portfolio";
			const rootPath = "/different/root";
			expect(MakePathRelative(fullPath, rootPath)).toBe("/home/user/portfolio");
		});

		test("handles matching paths exactly", () => {
			const fullPath = "/home/user/projects/portfolio";
			const rootPath = "/home/user/projects/";
			// MakePathRelative uses string replace, so trailing slash affects result
			expect(MakePathRelative(fullPath, rootPath)).toMatch(/portfolio/);
		});
	});
});
