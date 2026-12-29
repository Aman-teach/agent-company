import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { jobPatchSchema } from '@/lib/validation';
import { logEvent } from '@/lib/events';
export async function PATCH(req: Request, {params}:{params:Promise<{id:string}>}){
  const {id}=await params;
  const parsed=jobPatchSchema.safeParse(await req.json());
  if(!parsed.success) return NextResponse.json({error:'Bad state'},{status:400});
  const job=await prisma.job.update({where:{id},data:{state:parsed.data.state},include:{assignee:true}});
  await prisma.message.create({data:{jobId:id,agentId:job.assigneeId,fromName:'Max',toName:'Aman',body:`Job state changed to ${parsed.data.state}.`,kind:'update'}});
  await logEvent('job.state','Max',`${job.title} -> ${parsed.data.state}`,'',id);
  return NextResponse.json({job});
}
