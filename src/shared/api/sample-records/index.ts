import "./configure-validation";

import { ApiError, readJsonResponse } from "../fetch-api";
import {
  getListSampleRecordsUrl,
  getSampleRecord as generatedGetSampleRecord,
  listSampleRecords as generatedListSampleRecords,
  renameSampleRecord as generatedRenameSampleRecord,
  type getSampleRecordResponse,
  type listSampleRecordsResponse,
  type renameSampleRecordResponse,
} from "../generated/sample-records";
import { SampleRecord, SampleRecordList } from "../generated/schemas";

export type { SampleRecordListOutput, SampleRecordOutput } from "../generated/schemas";

export function getListSampleRecordsQueryKey() {
  return [getListSampleRecordsUrl()] as const;
}

export function getGetSampleRecordQueryKey(recordId: string) {
  return [`${getListSampleRecordsUrl()}/${recordId}`] as const;
}

function requireRecordId(recordId: string) {
  if (!recordId || recordId === "." || recordId === ".." || /[\uD800-\uDFFF]/u.test(recordId)) {
    throw new ApiError({ kind: "identifier" });
  }
}

export async function listSampleRecords(options?: RequestInit) {
  const response = await generatedListSampleRecords(options);
  return readJsonResponse(
    response,
    200 satisfies listSampleRecordsResponse["status"],
    SampleRecordList,
    options?.signal,
  );
}

export async function getSampleRecord(recordId: string, options?: RequestInit) {
  requireRecordId(recordId);
  const response = await generatedGetSampleRecord(recordId, options);
  const record = await readJsonResponse(
    response,
    200 satisfies getSampleRecordResponse["status"],
    SampleRecord,
    options?.signal,
  );
  if (record.id !== recordId) throw new ApiError({ kind: "validation" });
  return record;
}

export async function renameSampleRecord(recordId: string, title: string) {
  requireRecordId(recordId);
  const response = await generatedRenameSampleRecord(recordId, { title });
  const record = await readJsonResponse(
    response,
    200 satisfies renameSampleRecordResponse["status"],
    SampleRecord,
  );
  if (record.id !== recordId) throw new ApiError({ kind: "validation" });
  return record;
}
