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
export { extract } from './src/evidence/extract.ts';
export type { Extraction, Evidence, EvidenceFile, AuditReport, ContextPack } from './src/evidence/extract.ts';
export { draftBusinessDoc } from './src/handoff/draft.ts';
export type { Draft, Traceability, TraceLink } from './src/handoff/draft.ts';
export { gate, spec, parseQuestions } from './src/handoff/gate.ts';
export { splitDrafts } from './src/handoff/split.ts';
export type { RoutingPlan, AppRoute, SplitResult } from './src/handoff/split.ts';
export type { GateResult, GateFinding, SpecResult } from './src/handoff/gate.ts';
export { loadPlan, stage } from './src/migration/stage.ts';
export type { MigrationPlan, Staging, StagedRow, TableSpec, FieldSpec, ObserveSpec } from './src/migration/stage.ts';
export { apply } from './src/migration/apply.ts';
export type { ApplyLog } from './src/migration/apply.ts';
export { verify } from './src/verification/parity.ts';
export type { ParityReport, ParityStatus } from './src/verification/parity.ts';
export { recalculate } from './src/formulas/engine.ts';
export type { Engine, CellRef } from './src/formulas/engine.ts';
