import { LocalStorage } from "@raycast/api";
import { isForeignWordQuery } from "./providers/prompt";
import { importWords, type ImportResult, type WordInput } from "./vocabulary";

export interface HistoryRecord {
  id: string;
  created_at: string;
  mode: string;
  result: { original: string; text: string; from: string; to: string; error?: string };
  provider?: string;
}

export interface HistoryImportResult extends ImportResult {
  skipped: number;
}

export function eligibleRecords(records: HistoryRecord[]): HistoryRecord[] {
  return records
    .filter(
      (record) =>
        record.mode === "translate" &&
        !record.result.error &&
        record.result.text?.trim().length > 0 &&
        record.result.original?.trim().length > 0 &&
        isForeignWordQuery(record.result.from, record.result.to, record.result.original),
    )
    .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
}

function readHistory(stored: string | null | undefined): HistoryRecord[] {
  if (!stored) return [];
  try {
    const parsed = JSON.parse(stored);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function importFromHistory(): Promise<HistoryImportResult> {
  const stored = await LocalStorage.getItem<string>("history");
  const records = readHistory(stored);
  const eligible = eligibleRecords(records);
  const inputs: WordInput[] = eligible.map((record) => ({
    text: record.result.original,
    raw: record.result.text,
    from: record.result.from,
    to: record.result.to,
    provider: record.provider,
  }));
  const { added, merged } = await importWords(inputs);
  return { added, merged, skipped: records.length - eligible.length };
}
