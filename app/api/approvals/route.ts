import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { approvalCreateSchema } from '@/lib/validation';
import { logEvent } from '@/lib/events';
export async function POST(req:Request){
  const parsed=approvalCreateSchema.safeParse(await req.json());
  if(!parsed.success) return NextResponse.json({error:parsed.error.issues[0]?.message||'Bad approval'},{status:400});
  const {attachments,...data}=parsed.data;
  if(data.jobId && !await prisma.job.findUnique({where:{id:data.jobId}})) return NextResponse.json({error:'Job not found'},{status:404});
  const approval=await prisma.approval.create({data:{...data,attachments:{create:attachments}},include:{attachments:true}});
  await logEvent('approval.created','Max',`Approval ready: ${approval.title}`,attachments.length?`${attachments.length} attachment(s)`:'No attachment',approval.id);
  return NextResponse.json({approval},{status:201});
}
