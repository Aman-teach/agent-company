import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { attachmentCreateSchema } from '@/lib/validation';
import { logEvent } from '@/lib/events';
export async function POST(req:Request){
  const parsed=attachmentCreateSchema.safeParse(await req.json());
  if(!parsed.success) return NextResponse.json({error:parsed.error.issues[0]?.message||'Bad attachment'},{status:400});
  const {approvalId,jobId,outputId,messageId,...data}=parsed.data;
  const checks=await Promise.all([
    approvalId?prisma.approval.findUnique({where:{id:approvalId}}):null,
    jobId?prisma.job.findUnique({where:{id:jobId}}):null,
    outputId?prisma.output.findUnique({where:{id:outputId}}):null,
    messageId?prisma.message.findUnique({where:{id:messageId}}):null,
  ]);
  if((approvalId&&!checks[0])||(jobId&&!checks[1])||(outputId&&!checks[2])||(messageId&&!checks[3])) return NextResponse.json({error:'Attachment target not found'},{status:404});
  const attachment=await prisma.attachment.create({data:{...data,approvalId,jobId,outputId,messageId}});
  await logEvent('attachment.added',data.createdBy,`Attached ${data.title}`,data.url,attachment.id);
  return NextResponse.json({attachment},{status:201});
}
