import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { agentCreateSchema } from '@/lib/validation';
import { logEvent } from '@/lib/events';
export async function POST(req: Request){
  const parsed=agentCreateSchema.safeParse(await req.json());
  if(!parsed.success) return NextResponse.json({error:parsed.error.flatten()},{status:400});
  const id=parsed.data.name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')+'-'+Date.now().toString(36);
  const count=await prisma.agent.count({where:{kind:'future'}});
  const agent=await prisma.agent.create({data:{id,name:parsed.data.name,role:parsed.data.role,kind:'future',status:'offline',currentWork:'Slot created. Connect through Max when ready.',salaryTarget:parsed.data.salaryTarget,salaryShare:0,performanceScore:0,proactiveScore:0,qualityScore:0,permissions:'Connect through Max',x:120+(count%3)*200,y:430}});
  await logEvent('agent.slot_created','Aman',`Future agent slot: ${agent.name}`,agent.role,agent.id);
  return NextResponse.json({agent},{status:201});
}
