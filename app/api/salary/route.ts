import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { salaryPatchSchema } from '@/lib/validation';
import { logEvent } from '@/lib/events';
export async function PATCH(req: Request){
  const parsed=salaryPatchSchema.safeParse(await req.json());
  if(!parsed.success) return NextResponse.json({error:parsed.error.flatten()},{status:400});
  const setting=await prisma.salarySetting.upsert({where:{id:'main'},update:{poolPercent:parsed.data.poolPercent,month:parsed.data.month},create:{id:'main',poolPercent:parsed.data.poolPercent,month:parsed.data.month}});
  if(parsed.data.revenueAmount && parsed.data.revenueAmount>0){
    await prisma.revenueEntry.create({data:{label:parsed.data.revenueLabel||'Manual revenue',amount:parsed.data.revenueAmount,month:parsed.data.month,source:'manual'}});
  }
  await logEvent('salary.updated','Aman','Salary settings updated',`${parsed.data.poolPercent}% pool for ${parsed.data.month}`);
  return NextResponse.json({setting});
}
