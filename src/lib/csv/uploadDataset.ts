import type { CountryIndicatorInsert } from './parseCountryIndicators';
import { parseCountryIndicatorsCsv } from './parseCountryIndicators';
import { operationalParsers } from './parseOperational';

const BATCH_SIZE = 200;

type ClearAll = () => Promise<null>;
type InsertBatch = (args: { rows: CountryIndicatorInsert[] }) => Promise<{ inserted: number }>;
type LogUpload = (args: {
  datasetType: string;
  filename: string;
  rowCount: number;
  status: string;
}) => Promise<null>;

export async function replaceCountryIndicators(args: {
  rows: CountryIndicatorInsert[];
  clearAll: ClearAll;
  insertBatch: InsertBatch;
  log: LogUpload;
  filename: string;
}): Promise<{ rowCount: number }> {
  await args.clearAll();
  for (let i = 0; i < args.rows.length; i += BATCH_SIZE) {
    const chunk = args.rows.slice(i, i + BATCH_SIZE);
    await args.insertBatch({ rows: chunk });
  }
  await args.log({
    datasetType: 'country_indicators',
    filename: args.filename,
    rowCount: args.rows.length,
    status: 'ok',
  });
  return { rowCount: args.rows.length };
}

export async function uploadCountryIndicators(
  text: string,
  filename: string,
  mutations: { clearAll: ClearAll; insertBatch: InsertBatch; log: LogUpload }
): Promise<{ rowCount: number }> {
  const rows = parseCountryIndicatorsCsv(text);
  return replaceCountryIndicators({
    rows,
    clearAll: mutations.clearAll,
    insertBatch: mutations.insertBatch,
    log: mutations.log,
    filename,
  });
}

export async function uploadOperationalDataset(
  text: string,
  filename: string,
  datasetType: Exclude<keyof typeof operationalParsers, never>,
  replace: (args: { rows: unknown[] }) => Promise<{ inserted: number }>,
  log: LogUpload
): Promise<{ rowCount: number }> {
  const rows = operationalParsers[datasetType](text) as unknown[];
  await replace({ rows });
  await log({ datasetType, filename, rowCount: rows.length, status: 'ok' });
  return { rowCount: rows.length };
}
