import { NextResponse } from 'next/server';
export const dynamic='force-dynamic';
export async function GET(){
  const token=process.env.TODOIST_API_TOKEN;
  if(!token) return NextResponse.json({connected:false,tasks:[],message:'Add TODOIST_API_TOKEN to local .env and restart.'});
  const res=await fetch('https://api.todoist.com/rest/v2/tasks',{headers:{Authorization:`Bearer ${token}`},cache:'no-store'});
  if(!res.ok) return NextResponse.json({connected:false,tasks:[],message:`Todoist returned ${res.status}`},{status:200});
  const tasks=await res.json();
  return NextResponse.json({connected:true,tasks:tasks.slice(0,50).map((t:any)=>({id:t.id,content:t.content,projectId:t.project_id,priority:t.priority,due:t.due?.date??null,labels:t.labels??[]}))});
}
