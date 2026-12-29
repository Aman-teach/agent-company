import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { jobCreateSchema } from '@/lib/validation';
import { logEvent } from '@/lib/events';
export async function POST(req: Request){
  const parsed = jobCreateSchema.safeParse(await req.json());
  if(!parsed.success) return NextResponse.json({error:parsed.error.flatten()},{status:400});
  const agent = await prisma.agent.findUnique({where:{id:parsed.data.assigneeId}});
  if(!agent || agent.kind==='boss' || agent.kind==='future') return NextResponse.json({error:'Choose Max or a connected agent'},{status:400});
  const {attachment,...jobData}=parsed.data;
  const job = await prisma.job.create({data:{...jobData,state:'instructed',createdBy:'Aman',routedBy:'Max',attachments:attachment?{create:[attachment]}:undefined},include:{attachments:true}});
  await prisma.message.createMany({data:[
    {jobId:job.id,agentId:agent.id,fromName:'Aman',toName:'Max',body:parsed.data.instruction,kind:'instruction'},
    {jobId:job.id,agentId:agent.id,fromName:'Max',toName:agent.name,body:`Routed by Max for QA. ${parsed.data.instruction}`,kind:'routing'},
  ]});
  await prisma.agent.update({where:{id:agent.id},data:{status:'working',currentWork:parsed.data.title}});
  await logEvent('job.instructed','Aman',`Instructed ${agent.name}: ${job.title}`,parsed.data.instruction,job.id);
  return NextResponse.json({job},{status:201});
}
