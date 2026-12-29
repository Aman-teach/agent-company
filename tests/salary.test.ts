import { describe, expect, it } from 'vitest';
import { agentSalary, salaryPool } from '../lib/salary';
describe('salary engine', () => {
  it('funds pool only from revenue', () => {
    expect(salaryPool(8687.38, 30)).toBe(2606.21);
    expect(salaryPool(0, 30)).toBe(0);
  });
  it('splits Max and Kai shares', () => {
    const pool = salaryPool(8687.38, 30);
    expect(agentSalary(pool, {id:'max',salaryTarget:6000,salaryShare:.6,performanceScore:82}).earned).toBe(1563.73);
    expect(agentSalary(pool, {id:'kai',salaryTarget:4000,salaryShare:.4,performanceScore:76}).earned).toBe(1042.48);
  });
});
