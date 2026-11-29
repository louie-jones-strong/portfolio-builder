import Ajv from "ajv";
import addFormats from "ajv-formats";
import siteSchema from "../schemas/Site.schema.json";
import projectsSchema from "../schemas/Projects.schema.json";
import iconsSchema from "../schemas/Icons.schema.json";
import cvSchema from "../schemas/CV.schema.json";

const ajv = new Ajv({ allErrors: true, allowUnionTypes: true });
addFormats(ajv);

const validators = {
	"Site.json": ajv.compile(siteSchema),
	"Projects.json": ajv.compile(projectsSchema),
	"Icons.json": ajv.compile(iconsSchema),
	"CV.json": ajv.compile(cvSchema),
};

export type ConfigFileName = keyof typeof validators;

export function ValidateConfig(fileName: ConfigFileName, config: unknown): string[] {
	const validate = validators[fileName];
	if (validate(config)) {
		return [];
	}

	return (validate.errors ?? []).map((error) => {
		const location = error.instancePath || "(root)";
		return `${fileName} ${location} ${error.message ?? "is invalid"}`;
	});
}
