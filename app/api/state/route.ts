import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { agentSalary, salaryPool } from '@/lib/salary';
export const dynamic = 'force-dynamic';
export async function GET(){
  const [agents,jobs,messages,approvals,outputs,revenue,setting,events] = await Promise.all([
    prisma.agent.findMany({orderBy:{createdAt:'asc'}}),
    prisma.job.findMany({include:{assignee:true,attachments:true},orderBy:{updatedAt:'desc'},take:50}),
    prisma.message.findMany({include:{attachments:true},orderBy:{createdAt:'desc'},take:80}),
    prisma.approval.findMany({include:{attachments:true,job:{include:{assignee:true}}},orderBy:{createdAt:'desc'},take:30}),
    prisma.output.findMany({include:{agent:true,attachments:true},orderBy:{createdAt:'desc'},take:30}),
    prisma.revenueEntry.findMany({orderBy:{createdAt:'desc'}}),
    prisma.salarySetting.findUnique({where:{id:'main'}}),
    prisma.event.findMany({orderBy:{createdAt:'desc'},take:80}),
  ]);
  const month = setting?.month ?? '2026-12';
  const monthRevenue = revenue.filter(r=>r.month===month).reduce((s,r)=>s+r.amount,0);
  const pool = salaryPool(monthRevenue, setting?.poolPercent ?? 30);
  const salaries = agents.filter(a=>a.kind==='chief'||a.kind==='agent').map(a=>({agentId:a.id,name:a.name,...agentSalary(pool,a)}));
  return NextResponse.json({agents,jobs,messages,approvals,outputs,revenue,setting,events,finance:{month,monthRevenue,pool,salaries}});
}
