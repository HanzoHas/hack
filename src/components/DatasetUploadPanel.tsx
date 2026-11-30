import React, { useState } from 'react';
import { useMutation, useQuery } from 'convex/react';
import { Upload } from 'lucide-react';
import { api } from '../../convex/_generated/api';
import type { DatasetType } from '../data/types';
import { uploadCountryIndicators, uploadOperationalDataset } from '../lib/csv/uploadDataset';

const DATASET_OPTIONS: { value: DatasetType; label: string; columns: string }[] = [
  {
    value: 'country_indicators',
    label: 'Country indicators',
    columns:
      'Entity, Code, is_country, Year, out_of_school_*, learning_adjusted_years_school, enrolment columns',
  },
  { value: 'schools', label: 'Schools', columns: 'id, name, country, region, lat, lon, …' },
  {
    value: 'student_cohorts',
    label: 'Student cohorts',
    columns: 'id, schoolId, country, grade, attendance, risk, …',
  },
  {
    value: 'intervention_cases',
    label: 'Intervention cases',
    columns: 'id, title, schoolId, country, status, …',
  },
  {
    value: 'material_inventory',
    label: 'Material inventory',
    columns: 'id, name, country, quantity, condition, …',
  },
  {
    value: 'redistribution_matches',
    label: 'Redistribution matches',
    columns: 'id, fromSchoolId, toSchoolId, status, …',
  },
  {
    value: 'resource_requests',
    label: 'Resource requests',
    columns: 'id, schoolId, country, item, status, …',
  },
  {
    value: 'planner_milestones',
    label: 'Planner milestones',
    columns: 'id, title, country, dueDate, done, …',
  },
];

export const DatasetUploadPanel: React.FC = () => {
  const [datasetType, setDatasetType] = useState<DatasetType>('country_indicators');
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const recent = useQuery(api.uploads.listRecent);
  const clearAll = useMutation(api.countryIndicators.clearAll);
  const insertBatch = useMutation(api.countryIndicators.insertBatch);
  const logUpload = useMutation(api.uploads.log);
  const replaceSchools = useMutation(api.operational.replaceSchools);
  const replaceStudentCohorts = useMutation(api.operational.replaceStudentCohorts);
  const replaceInterventionCases = useMutation(api.operational.replaceInterventionCases);
  const replaceMaterialInventory = useMutation(api.operational.replaceMaterialInventory);
  const replaceRedistributionMatches = useMutation(api.operational.replaceRedistributionMatches);
  const replaceResourceRequests = useMutation(api.operational.replaceResourceRequests);
  const replacePlannerMilestones = useMutation(api.operational.replacePlannerMilestones);

  const selected = DATASET_OPTIONS.find((o) => o.value === datasetType)!;

  const handleUpload = async () => {
    setError(null);
    setSuccess(null);
    if (!file) {
      setError('Choose a CSV file first.');
      return;
    }
    setBusy(true);
    try {
      const text = await file.text();
      const result = datasetType === 'country_indicators'
        ? await uploadCountryIndicators(text, file.name, { clearAll, insertBatch, log: logUpload })
        : await uploadOperationalDataset(text, file.name, datasetType as any, ({ rows }) => {
            const mutation = ({
              schools: replaceSchools,
              student_cohorts: replaceStudentCohorts,
              intervention_cases: replaceInterventionCases,
              material_inventory: replaceMaterialInventory,
              redistribution_matches: replaceRedistributionMatches,
              resource_requests: replaceResourceRequests,
              planner_milestones: replacePlannerMilestones,
            } as Record<string, (args: { rows: unknown[] }) => Promise<{ inserted: number }>)[datasetType];
            return mutation({ rows });
          }, logUpload);
      setSuccess(`Uploaded ${result.rowCount} ${selected.label.toLowerCase()} rows.`);
      setFile(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Upload failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="bg-light-surface border border-light-outline-variant rounded p-5 flex flex-col gap-4">
      <div>
        <h2 className="text-base font-semibold text-light-on-surface">Upload dataset</h2>
        <p className="text-sm text-light-on-surface-variant mt-1">
          Replace a table from a CSV. Re-upload clears prior rows for that dataset type.
        </p>
      </div>

      <label className="flex flex-col gap-1.5">
        <span className="text-xs font-medium text-light-on-surface-variant">Dataset type</span>
        <select
          value={datasetType}
          onChange={(e) => {
            setDatasetType(e.target.value as DatasetType);
            setError(null);
            setSuccess(null);
          }}
          className="px-3 py-2 rounded-sm border border-light-outline-variant bg-light-surface text-sm text-light-on-surface"
        >
          {DATASET_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </label>

      <p className="text-xs text-light-on-surface-variant">
        Expected columns: {selected.columns}
      </p>

      <label className="flex flex-col gap-1.5">
        <span className="text-xs font-medium text-light-on-surface-variant">CSV file</span>
        <input
          type="file"
          accept=".csv,text/csv"
          onChange={(e) => {
            setFile(e.target.files?.[0] ?? null);
            setError(null);
            setSuccess(null);
          }}
          className="text-sm text-light-on-surface file:mr-3 file:px-3 file:py-1.5 file:rounded-sm file:border file:border-light-outline-variant file:bg-light-surface-low file:text-xs file:font-medium"
        />
      </label>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={handleUpload}
          disabled={busy}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-sm bg-light-primary text-light-on-primary text-xs font-semibold disabled:opacity-60"
        >
          <Upload className="w-3.5 h-3.5" aria-hidden="true" />
          {busy ? 'Uploading…' : 'Upload'}
        </button>
        {file && (
          <span className="text-xs text-light-on-surface-variant truncate max-w-[16rem]">
            {file.name}
          </span>
        )}
      </div>

      {error && (
        <p className="text-sm text-light-error" role="alert">
          {error}
        </p>
      )}
      {success && (
        <p className="text-sm text-light-tertiary" role="status">
          {success}
        </p>
      )}

      <div className="border-t border-light-outline-variant pt-4">
        <h3 className="text-sm font-semibold text-light-on-surface mb-2">Recent uploads</h3>
        {!recent || recent.length === 0 ? (
          <p className="text-xs text-light-on-surface-variant">No uploads yet.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-light-outline-variant border border-light-outline-variant rounded">
            {recent.map((row) => (
              <li
                key={row._id}
                className="px-3 py-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 text-xs"
              >
                <span className="font-medium text-light-on-surface">
                  {row.filename}{' '}
                  <span className="font-normal text-light-on-surface-variant">
                    · {row.datasetType}
                  </span>
                </span>
                <span className="text-light-on-surface-variant tabular-nums">
                  {row.rowCount} rows · {row.status} ·{' '}
                  {new Date(row.uploadedAt).toLocaleString()}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
};
