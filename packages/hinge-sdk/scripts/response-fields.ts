export type Schema = {
  $ref?: string;
  type?: string | readonly string[];
  const?: string | number | boolean;
  format?: string;
  pattern?: string;
  minimum?: number;
  properties?: Record<string, Schema>;
  required?: string[];
  items?: Schema;
  additionalProperties?: boolean | Schema;
  anyOf?: Schema[];
  minLength?: number;
  minItems?: number;
  maxItems?: number;
  uniqueItems?: boolean;
};

// These native response models have optional fields even when a single account
// populated every field in the capture. Retain each supplied value's schema.
export function optionalFields(model: Schema | undefined, keep: string[] = []) {
  if (!model?.properties) return;
  if (model.required) model.required = model.required.filter((key) => keep.includes(key));
  for (const [name, field] of Object.entries(model.properties)) {
    if (!keep.includes(name) && typeof field.type === "string" && field.type !== "null") {
      field.type = [field.type, "null"];
    }
  }
}
