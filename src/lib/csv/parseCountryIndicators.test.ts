import { describe, it, expect } from 'vitest';
import { parseCountryIndicatorsCsv } from './parseCountryIndicators';

describe('parseCountryIndicatorsCsv', () => {
  it('parses education_combined headers and skips non-countries', () => {
    const csv = `Entity,Code,is_country,Year,out_of_school_male,out_of_school_female,out_of_school_total,learning_adjusted_years_school,pct_no_formal_education,pct_some_formal_education,primary_net_enrol_male,primary_net_enrol_female,secondary_net_enrol_male,secondary_net_enrol_female,tertiary_gross_enrol_male,tertiary_gross_enrol_female
Afghanistan,AFG,True,2017,100,200,300,4.87,2,98,0.5,0.4,0.3,0.2,0.1,0.05
World,OWID_WRL,False,2017,1,1,2,,,,,,,`;
    const rows = parseCountryIndicatorsCsv(csv);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      code: 'AFG',
      year: 2017,
      outOfSchoolTotal: 300,
      learningAdjustedYears: 4.87,
    });
  });

  it('rejects CSV missing Code or Year columns', () => {
    expect(() => parseCountryIndicatorsCsv('Entity,Foo\nA,1')).toThrow(/Code|Year/);
  });
});
