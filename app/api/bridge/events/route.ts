import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { logEvent } from '@/lib/events';
function authorized(req:Request){
  const expected=process.env.MAX_BRIDGE_TOKEN;
  if(!expected || expected==='change-me-local-only') return true;
  return req.headers.get('x-max-bridge-token')===expected;
}
export async function GET(req:Request){
  if(!authorized(req)) return NextResponse.json({error:'Unauthorized bridge'},{status:401});
  const since=new URL(req.url).searchParams.get('since');
  const events=await prisma.event.findMany({where:since?{createdAt:{gt:new Date(since)}}:{},orderBy:{createdAt:'asc'},take:100});
  return NextResponse.json({events});
}
export async function POST(req:Request){
  if(!authorized(req)) return NextResponse.json({error:'Unauthorized bridge'},{status:401});
  const body=await req.json();
  const event=await logEvent(String(body.type||'bridge.update'),String(body.actor||'Max'),String(body.title||'Bridge update'),String(body.detail||''),String(body.entityId||''));
  return NextResponse.json({event},{status:201});
}
