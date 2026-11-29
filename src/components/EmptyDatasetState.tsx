import React from 'react';
import { EMPTY_DATASET_COPY } from '../data/types';

export const EmptyDatasetState: React.FC<{ message?: string }> = ({
  message = EMPTY_DATASET_COPY,
}) => (
  <div className="bg-light-surface border border-light-outline-variant rounded p-8 text-center">
    <p className="text-sm text-light-on-surface-variant">{message}</p>
  </div>
);
