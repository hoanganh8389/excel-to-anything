/**
 * Excel to Anything: inspect a workbook read-only and describe what it holds, so a coding agent can
 * recover the business rules with evidence and hand them to Clone Everything.
 *
 * @module
 */
export { inspect, VERSION } from './src/inspect.ts';
export type { WorkbookProfile, SheetProfile, Finding, InspectOptions } from './src/inspect.ts';
export { loadWorkbook, RefusedError } from './src/workbook/load.ts';
export { DEFAULT_LIMITS } from './src/workbook/zip.ts';
export type { ZipLimits } from './src/workbook/zip.ts';
export { families, toR1C1, functionsOf } from './src/formulas/families.ts';
export type { Family } from './src/formulas/families.ts';
export type { Region, Column } from './src/profiling/regions.ts';
