import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { logEvent } from '@/lib/events';
import { isBridgeAuthorized } from '@/lib/auth-core';
function authorized(req:Request){ return isBridgeAuthorized(req.headers); }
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
