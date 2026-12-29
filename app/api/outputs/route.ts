import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { outputCreateSchema } from '@/lib/validation';
import { logEvent } from '@/lib/events';
export async function POST(req:Request){
  const parsed=outputCreateSchema.safeParse(await req.json());
  if(!parsed.success) return NextResponse.json({error:parsed.error.issues[0]?.message||'Bad output'},{status:400});
  const {attachment,approvalTitle,...data}=parsed.data;
  const output=await prisma.output.create({data:{...data,attachments:attachment?{create:[attachment]}:undefined},include:{attachments:true,agent:true}});
  let approval=null;
  if(approvalTitle){
    approval=await prisma.approval.create({data:{title:approvalTitle,detail:data.summary,jobId:data.jobId,attachments:attachment?{create:[attachment]}:undefined},include:{attachments:true}});
  }
  await logEvent('output.created',output.agent?.name||'Max',`Output ready: ${output.title}`,attachment?attachment.url:data.summary,output.id);
  return NextResponse.json({output,approval},{status:201});
}
