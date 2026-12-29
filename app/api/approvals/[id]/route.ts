import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { approvalPatchSchema } from '@/lib/validation';
import { logEvent } from '@/lib/events';
export async function PATCH(req: Request,{params}:{params:Promise<{id:string}>}){
  const {id}=await params;
  const parsed=approvalPatchSchema.safeParse(await req.json());
  if(!parsed.success) return NextResponse.json({error:'Bad decision'},{status:400});
  const approval=await prisma.approval.update({where:{id},data:{state:parsed.data.state,decidedAt:new Date()}});
  if(approval.jobId) await prisma.job.update({where:{id:approval.jobId},data:{state:parsed.data.state==='approved'?'working':parsed.data.state==='parked'?'parked':'blocked'}});
  await logEvent('approval.decided','Aman',`${approval.title}: ${parsed.data.state}`,'',id);
  return NextResponse.json({approval});
}
