/** BMI = kg / (m^2). Returns null if height missing or invalid. */
export function computeBmiKgM2(kg: number, heightCm: number): number | null {
  if (!heightCm || heightCm <= 0 || !kg || kg <= 0) return null;
  const m = heightCm / 100;
  return Math.round((kg / (m * m)) * 10) / 10;
}

export function bmiCategory(bmi: number): string {
  if (bmi < 18.5) return 'Underweight';
  if (bmi < 25) return 'Normal';
  if (bmi < 30) return 'Overweight';
  return 'Obese';
}
