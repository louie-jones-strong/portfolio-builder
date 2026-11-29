import Ajv from "ajv";
import addFormats from "ajv-formats";
import siteSchema from "../schemas/Site.schema.json";
import projectsSchema from "../schemas/Projects.schema.json";
import iconsSchema from "../schemas/Icons.schema.json";
import roleSchema from "../schemas/Role.schema.json";
import { type ProjectConfig, type RoleConfig } from "./ConfigProcessor";

const ajv = new Ajv({ allErrors: true, allowUnionTypes: true });
addFormats(ajv);

const validators = {
	"Site.json": ajv.compile(siteSchema),
	"Projects.json": ajv.compile(projectsSchema),
	"Icons.json": ajv.compile(iconsSchema),
};

const validateRole = ajv.compile(roleSchema);

export type ConfigFileName = keyof typeof validators;

export type RoleFile = {
	roleId: string;
	config: unknown;
};

type ErrorSource = { errors?: { instancePath: string; message?: string }[] | null };

function FormatErrors(fileName: string, validate: ErrorSource): string[] {
	return (validate.errors ?? []).map((error) => {
		const location = error.instancePath || "(root)";
		return `${fileName} ${location} ${error.message ?? "is invalid"}`;
	});
}

export function ValidateConfig(fileName: ConfigFileName, config: unknown): string[] {
	const validate = validators[fileName];
	if (validate(config)) {
		return [];
	}

	return FormatErrors(fileName, validate);
}

export function ValidateRoleSchemas(roles: RoleFile[]): string[] {
	return roles.flatMap((role) => (validateRole(role.config) ? [] : FormatErrors(`roles/${role.roleId}.json`, validateRole)));
}

export function ValidateRoles(projectConfig: ProjectConfig, roles: RoleFile[], defaultRole?: string): string[] {
	const errors: string[] = [];
	const roleIds = new Set(roles.map((role) => role.roleId));

	if (defaultRole !== undefined && !roleIds.has(defaultRole)) {
		errors.push(`Site.json DefaultRole "${defaultRole}" has no roles/${defaultRole}.json`);
	}

	for (const role of roles) {
		// Roles that fail the schema are reported by ValidateRoleSchemas and skipped here.
		if (!validateRole(role.config)) {
			continue;
		}
		errors.push(...ValidateRoleReferences(projectConfig, role.config as RoleConfig, role.roleId));
	}

	for (const [projectKey, project] of Object.entries(projectConfig)) {
		const bulletIds = Object.keys(project.BulletPoints ?? {});
		for (const [roleId, override] of Object.entries(project.Roles ?? {})) {
			if (!roleIds.has(roleId)) {
				errors.push(`Projects.json ${projectKey}.Roles has override for "${roleId}" but no roles/${roleId}.json exists`);
			}
			for (const bulletId of override.BulletPoints ?? []) {
				if (!bulletIds.includes(bulletId)) {
					errors.push(`Projects.json ${projectKey}.Roles.${roleId} bullet "${bulletId}" does not exist in the project's BulletPoints`);
				}
			}
		}
	}

	return errors;
}

function ValidateRoleReferences(projectConfig: ProjectConfig, role: RoleConfig, roleId: string): string[] {
	const errors: string[] = [];
	const fileName = `roles/${roleId}.json`;

	for (const projectKey of Object.keys(projectConfig)) {
		const inPrioritized = role.PrioritizedProjects.includes(projectKey);
		const inExcluded = role.ExcludedProjects.includes(projectKey);
		if (!inPrioritized && !inExcluded) {
			errors.push(`${fileName} project "${projectKey}" must be listed in either PrioritizedProjects or ExcludedProjects`);
		} else if (inPrioritized && inExcluded) {
			errors.push(`${fileName} project "${projectKey}" is listed in both PrioritizedProjects and ExcludedProjects`);
		}
	}

	for (const key of [...role.PrioritizedProjects, ...role.ExcludedProjects]) {
		if (!(key in projectConfig)) {
			errors.push(`${fileName} references unknown project "${key}"`);
		}
	}

	if (!role.PrioritizedProjects.includes(role.ProfileKey)) {
		errors.push(`${fileName} ProfileKey "${role.ProfileKey}" must be included in PrioritizedProjects`);
	}

	return errors;
}
