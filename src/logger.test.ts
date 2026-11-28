import { expect, test, describe, beforeEach, afterEach, mock } from "bun:test";
import { Logger, LogLevel } from "./logger";
import { tmpdir } from "os";
import { join } from "path";
import { existsSync, readFileSync, rmSync, mkdirSync } from "fs";

describe("Logger", () => {
	let testDir: string;
	let testLogPath: string;

	beforeEach(() => {
		testDir = join(tmpdir(), `test-logger-${Math.random().toString(36).substring(7)}`);
		mkdirSync(testDir, { recursive: true });
		testLogPath = join(testDir, "test.log");
	});

	afterEach(() => {
		if (existsSync(testDir)) {
			rmSync(testDir, { recursive: true });
		}
	});

	test("creates logger with default options", () => {
		const logger = new Logger();
		expect(logger).toBeDefined();
	});

	test("sets log file path", () => {
		const logger = new Logger();
		expect(() => logger.setLogFilePath(testLogPath)).not.toThrow();
		expect(existsSync(testLogPath)).toBe(true);
	});

	test("writes to log file", () => {
		const logger = new Logger({ fileMinLevel: "info" });
		logger.setLogFilePath(testLogPath);
		logger.info("Test message");

		const logContent = readFileSync(testLogPath, "utf-8");
		expect(logContent).toContain("Test message");
		expect(logContent).toContain('"level":"info"');
	});

	test("respects file log level", () => {
		const logger = new Logger({ fileMinLevel: "error" });
		logger.setLogFilePath(testLogPath);
		logger.info("Info message");
		logger.error("Error message");

		const logContent = readFileSync(testLogPath, "utf-8");
		expect(logContent).not.toContain("Info message");
		expect(logContent).toContain("Error message");
	});

	test("logs different levels", () => {
		const logger = new Logger({ fileMinLevel: "debug" });
		logger.setLogFilePath(testLogPath);

		logger.debug("Debug message");
		logger.info("Info message");
		logger.warn("Warning message");
		logger.error("Error message");

		const logContent = readFileSync(testLogPath, "utf-8");
		expect(logContent).toContain("Debug message");
		expect(logContent).toContain("Info message");
		expect(logContent).toContain("Warning message");
		expect(logContent).toContain("Error message");
	});

	test("includes data in log entries", () => {
		const logger = new Logger({ fileMinLevel: "info" });
		logger.setLogFilePath(testLogPath);

		logger.info("Test message", { key: "value" });

		const logContent = readFileSync(testLogPath, "utf-8");
		expect(logContent).toContain("Test message");
		expect(logContent).toContain('"key":"value"');
	});

	test("can change console log level", () => {
		const logger = new Logger({ consoleMinLevel: "info" });
		logger.setConsoleLogLevel("error");
		expect(() => logger.error("Test")).not.toThrow();
	});

	test("can change file log level", () => {
		const logger = new Logger({ fileMinLevel: "info" });
		logger.setFileLogLevel("debug");
		logger.setLogFilePath(testLogPath);
		logger.debug("Debug message");

		const logContent = readFileSync(testLogPath, "utf-8");
		expect(logContent).toContain("Debug message");
	});

	test("clears log file on initialization", () => {
		const logger1 = new Logger({ fileMinLevel: "info" });
		logger1.setLogFilePath(testLogPath);
		logger1.info("First message");

		const logger2 = new Logger({ fileMinLevel: "info" });
		logger2.setLogFilePath(testLogPath);

		const logContent = readFileSync(testLogPath, "utf-8");
		expect(logContent).not.toContain("First message");
		expect(logContent.trim()).toBe("");
	});

	test("includes timestamp in log entries", () => {
		const logger = new Logger({ fileMinLevel: "info" });
		logger.setLogFilePath(testLogPath);

		logger.info("Test message");

		const logContent = readFileSync(testLogPath, "utf-8");
		const logEntry = JSON.parse(logContent.trim());
		expect(logEntry.timestamp).toBeDefined();
		expect(typeof logEntry.timestamp).toBe("string");
	});
});

