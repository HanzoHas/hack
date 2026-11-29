import { describe, it, expect, vi } from 'vitest';
import { replaceCountryIndicators } from './uploadDataset';

describe('replaceCountryIndicators', () => {
  it('uploadCountryIndicators clears then inserts in batches of 200', async () => {
    const clearAll = vi.fn(async () => null);
    const insertBatch = vi.fn(async ({ rows }) => ({ inserted: rows.length }));
    const log = vi.fn(async () => null);
    const rows = Array.from({ length: 450 }, (_, i) => ({
      entity: `C${i}`,
      code: `C${String(i).padStart(3, '0')}`,
      isCountry: true,
      year: 2020,
      uploadedAt: 0,
    }));
    await replaceCountryIndicators({
      rows,
      clearAll,
      insertBatch,
      log,
      filename: 't.csv',
    });
    expect(clearAll).toHaveBeenCalledOnce();
    expect(insertBatch).toHaveBeenCalledTimes(3); // 200+200+50
    expect(log).toHaveBeenCalledWith(
      expect.objectContaining({
        rowCount: 450,
        datasetType: 'country_indicators',
        status: 'ok',
      })
    );
  });
});
