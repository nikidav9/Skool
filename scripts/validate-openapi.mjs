import { readFileSync } from 'node:fs';
import { parseDocument } from 'yaml';

const source = readFileSync(new URL('../apps/api/openapi.yaml', import.meta.url), 'utf8');
const document = parseDocument(source, { uniqueKeys: true });
if (document.errors.length) {
  throw new AggregateError(document.errors, 'OpenAPI YAML parsing failed.');
}
const contract = document.toJS();
if (contract.openapi !== '3.1.0') throw new Error('OpenAPI document must use version 3.1.0.');
if (!contract.paths || Object.keys(contract.paths).length < 10) throw new Error('OpenAPI path list looks incomplete.');
if (!contract.components?.securitySchemes?.sessionCookie) throw new Error('Session cookie security scheme is missing.');
console.log(`OpenAPI ${contract.openapi}: ${Object.keys(contract.paths).length} paths parsed.`);
