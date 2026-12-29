import { prisma } from '@/lib/prisma';
export const dynamic='force-dynamic';
export async function GET(){
  const encoder=new TextEncoder();
  let lastId='';
  const stream=new ReadableStream({
    async start(controller){
      const send=(data:unknown)=>controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
      send({type:'connected',at:new Date().toISOString()});
      const timer=setInterval(async()=>{
        try{
          const events=await prisma.event.findMany({orderBy:{createdAt:'desc'},take:5});
          const newest=events[0];
          if(newest && newest.id!==lastId){ lastId=newest.id; send({type:'event',event:newest}); }
          else send({type:'heartbeat',at:new Date().toISOString()});
        }catch{ send({type:'error'}); }
      },3000);
      setTimeout(()=>{clearInterval(timer);controller.close();},1000*60*10);
    }
  });
  return new Response(stream,{headers:{'Content-Type':'text/event-stream','Cache-Control':'no-cache, no-transform',Connection:'keep-alive'}});
}
