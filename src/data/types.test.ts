import { describe, it, expect } from 'vitest';
import { ORGANIZATIONS } from './types';

describe('client constants', () => {
  it('exposes only the global organization', () => {
    expect(ORGANIZATIONS).toHaveLength(1);
    expect(ORGANIZATIONS[0].id).toBe('global');
  });
});
