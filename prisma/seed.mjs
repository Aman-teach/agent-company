import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
async function main(){
  const agents=[
    {id:'aman',name:'Aman',role:'Final approver',kind:'boss',status:'waiting',currentWork:'Decisions only. Business main, JOA protected floor.',salaryTarget:0,salaryShare:0,performanceScore:100,proactiveScore:100,qualityScore:100,permissions:'Final yes on client send, publish, money and scope',x:320,y:0},
    {id:'max',name:'Max',role:'Chief of staff',kind:'chief',status:'working',currentWork:'Routing work, QA, approvals and salary ledger',salaryTarget:6000,salaryShare:0.6,performanceScore:82,proactiveScore:86,qualityScore:80,permissions:'Brief agents, QA outputs, bring decisions to Aman',x:320,y:190},
    {id:'kai',name:'Kai',role:'Client-work manager',kind:'agent',status:'waiting',currentWork:'Tuesday ideas and mining QA waiting for Aman call',salaryTarget:4000,salaryShare:0.4,performanceScore:76,proactiveScore:84,qualityScore:74,permissions:'Research and prep only. No client contact, no scripting, no vidIQ',x:40,y:210},
    {id:'future-content',name:'Content Manager',role:'Open role',kind:'future',status:'offline',currentWork:'Not connected yet',salaryTarget:3000,salaryShare:0,performanceScore:0,proactiveScore:0,qualityScore:0,permissions:'Connect through Max when role is real',x:600,y:210},
    {id:'future-research',name:'Research Agent',role:'Open role',kind:'future',status:'offline',currentWork:'Not connected yet',salaryTarget:3000,salaryShare:0,performanceScore:0,proactiveScore:0,qualityScore:0,permissions:'Connect through Max when role is real',x:190,y:390},
    {id:'future-ops',name:'Operations Agent',role:'Open role',kind:'future',status:'offline',currentWork:'Not connected yet',salaryTarget:3000,salaryShare:0,performanceScore:0,proactiveScore:0,qualityScore:0,permissions:'Connect through Max when role is real',x:450,y:390},
  ];
  for(const a of agents) await prisma.agent.upsert({where:{id:a.id},update:a,create:a});
  await prisma.salarySetting.upsert({where:{id:'main'},update:{poolPercent:30,month:'2026-12'},create:{id:'main',poolPercent:30,month:'2026-12'}});
  const existingRevenue=await prisma.revenueEntry.findFirst({where:{month:'2026-12',label:'Byron Walsh AUD 150 via Wise'}});
  if(!existingRevenue) await prisma.revenueEntry.create({data:{label:'Byron Walsh AUD 150 via Wise',amount:8687.38,month:'2026-12',source:'Money Dashboard verified'}});
  const jobs=[
    {title:'31 Dec finish-time idea',instruction:'Decide whether to put the 31 Dec market finish-time idea in front today or park it. Needs Byron real session finish time.',state:'waiting_boss',assigneeId:'kai',priority:'high',dueLabel:'Expires 31 Dec'},
    {title:'Tuesday Byron core Option A or B',instruction:'Aman chooses keep locked core or swap S5 for Pain 2 family and sleep piece.',state:'waiting_boss',assigneeId:'kai',priority:'high',dueLabel:'Before S5 work'},
    {title:'Kai mining QA',instruction:'8 qualified ideas prepared, 0 saved to Notion, 0 vidIQ. Max QA complete, Aman finalises next job.',state:'qa',assigneeId:'kai',priority:'normal',dueLabel:'29 Dec'},
  ];
  const report={title:'Kai mining QA report',url:'/reports/kai-mining-qa-29-dec-2026.html',type:'website',createdBy:'Kai'};
  for(const j of jobs){
    let job=await prisma.job.findFirst({where:{title:j.title}});
    if(!job){
      job=await prisma.job.create({data:j});
      await prisma.message.create({data:{jobId:job.id,agentId:j.assigneeId,fromName:'Max',toName:'Aman',body:j.instruction,kind:'qa'}});
    }
    let approval=await prisma.approval.findFirst({where:{title:j.title}});
    if(!approval) approval=await prisma.approval.create({data:{title:j.title,detail:j.instruction,jobId:job.id,state:'waiting'}});
    if(j.title==='Kai mining QA'){
      for(const target of [{approvalId:approval.id},{jobId:job.id}]){
        const found=await prisma.attachment.findFirst({where:{...target,url:report.url}});
        if(!found) await prisma.attachment.create({data:{...report,...target}});
      }
    }
  }
  let out=await prisma.output.findFirst({where:{title:'Kai daily mining QA'}});
  if(!out) out=await prisma.output.create({data:{title:'Kai daily mining QA',summary:'8 qualified ideas prepared, 0 saved to Notion, 0 vidIQ, no scripts or client send.',kind:'qa',agentId:'kai'}});
  const outAttachment=await prisma.attachment.findFirst({where:{outputId:out.id,url:report.url}});
  if(!outAttachment) await prisma.attachment.create({data:{...report,outputId:out.id}});
  await prisma.event.create({data:{type:'system.seed',actor:'Max',title:'Agent Company seeded',detail:'December revenue recorded.'}});
}
main().finally(()=>prisma.$disconnect());
