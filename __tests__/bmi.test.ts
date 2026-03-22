import { bmiCategory, computeBmiKgM2 } from '@/utils/bmi';

describe('computeBmiKgM2', () => {
  it('returns BMI for valid inputs', () => {
    expect(computeBmiKgM2(70, 170)).toBeCloseTo(24.2, 1);
  });

  it('returns null when height missing', () => {
    expect(computeBmiKgM2(70, 0)).toBeNull();
  });
});

describe('bmiCategory', () => {
  it('labels ranges', () => {
    expect(bmiCategory(17)).toBe('Underweight');
    expect(bmiCategory(22)).toBe('Normal');
    expect(bmiCategory(27)).toBe('Overweight');
    expect(bmiCategory(32)).toBe('Obese');
  });
});
