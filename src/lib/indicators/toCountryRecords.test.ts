import { describe, it, expect } from 'vitest';
import { toCountryRecords } from './toCountryRecords';

describe('toCountryRecords', () => {
  it('maps indicator row to CountryRecord using centroid', () => {
    const countries = toCountryRecords([
      {
        entity: 'Kenya',
        code: 'KEN',
        isCountry: true,
        year: 2017,
        outOfSchoolTotal: 1000,
        learningAdjustedYears: 7.5,
        primaryNetEnrolMale: 80,
        primaryNetEnrolFemale: 82,
      },
    ]);
    expect(countries[0].code).toBe('KEN');
    expect(countries[0].name).toBe('Kenya');
    expect(countries[0].lat).toBeCloseTo(0.02, 0); // from iso3 map
    expect(countries[0].performanceIndex).toBeGreaterThan(0);
  });

  it('omits codes missing from centroid map', () => {
    expect(
      toCountryRecords([{ entity: 'X', code: 'ZZZ', isCountry: true, year: 2017 }])
    ).toEqual([]);
  });
});
