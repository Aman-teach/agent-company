import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { approvalPatchSchema } from '@/lib/validation';
import { logEvent } from '@/lib/events';
export async function PATCH(req: Request,{params}:{params:Promise<{id:string}>}){
  const {id}=await params;
  const parsed=approvalPatchSchema.safeParse(await req.json());
  if(!parsed.success) return NextResponse.json({error:parsed.error.issues[0]?.message||'Bad decision'},{status:400});
  const existing=await prisma.approval.findUnique({where:{id}});
  if(!existing) return NextResponse.json({error:'Approval not found'},{status:404});
  if(parsed.data.attachment) await prisma.attachment.create({data:{...parsed.data.attachment,approvalId:id}});
  const approval=await prisma.approval.update({where:{id},data:parsed.data.state?{state:parsed.data.state,decidedAt:new Date()}:{},include:{attachments:true}});
  if(parsed.data.state && approval.jobId) await prisma.job.update({where:{id:approval.jobId},data:{state:parsed.data.state==='approved'?'working':parsed.data.state==='parked'?'parked':'blocked'}});
  if(parsed.data.state) await logEvent('approval.decided','Aman',`${approval.title}: ${parsed.data.state}`,'',id);
  if(parsed.data.attachment) await logEvent('attachment.added',parsed.data.attachment.createdBy,`Attached ${parsed.data.attachment.title}`,parsed.data.attachment.url,id);
  return NextResponse.json({approval});
}
