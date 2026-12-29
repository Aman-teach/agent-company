export type SalaryAgent = { id: string; salaryTarget: number; salaryShare: number; performanceScore: number };
export function salaryPool(revenue: number, poolPercent: number) {
  return round2(Math.max(0, revenue) * Math.max(0, poolPercent) / 100);
}
export function agentSalary(pool: number, agent: SalaryAgent) {
  const earned = round2(pool * Math.max(0, agent.salaryShare));
  const capped = agent.salaryTarget > 0 ? Math.min(earned, agent.salaryTarget) : earned;
  const bonus = agent.performanceScore >= 85 ? round2(capped * 0.1) : 0;
  return { earned: capped, bonus, total: round2(capped + bonus), target: agent.salaryTarget, progress: agent.salaryTarget ? Math.min(100, Math.round(capped / agent.salaryTarget * 100)) : 0 };
}
export function round2(n: number) { return Math.round(n * 100) / 100; }
export function agentCredits(n: number) { return n.toLocaleString('en-IN', { maximumFractionDigits: n % 1 ? 2 : 0, minimumFractionDigits: n % 1 ? 2 : 0 }) + ' AC'; }
export function rupees(n: number) { return '₹' + n.toLocaleString('en-IN', { maximumFractionDigits: n % 1 ? 2 : 0, minimumFractionDigits: n % 1 ? 2 : 0 }); }
