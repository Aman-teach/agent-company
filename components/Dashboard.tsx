'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Background, BaseEdge, Controls, EdgeLabelRenderer, getBezierPath, Handle, MarkerType, MiniMap, Position, ReactFlow, type Edge, type EdgeProps, type Node, type NodeProps } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { motion } from 'framer-motion';
import { BriefcaseBusiness, Check, CircleDollarSign, Clock3, Inbox, ListTodo, MessageSquareText, Pause, Plus, Radio, ChevronDown, Search, ShieldCheck, Sparkles, UserRound, X, LogOut, ExternalLink, Paperclip, FileText, Image as ImageIcon, Globe2, FormInput, LayoutDashboard, Table2 } from 'lucide-react';
import { useUiStore } from '@/lib/store';
import { agentCredits, rupees } from '@/lib/salary';

type Agent = { id:string; name:string; role:string; kind:string; status:string; currentWork:string; salaryTarget:number; salaryShare:number; performanceScore:number; proactiveScore:number; qualityScore:number; permissions:string; x:number; y:number };
type Attachment = { id:string; title:string; url:string; type:string; createdBy:string };
type Job = { id:string; title:string; instruction:string; state:string; priority:string; dueLabel:string; assignee:Agent; attachments?:Attachment[]; createdAt:string };
type State = { agents:Agent[]; jobs:Job[]; messages:any[]; approvals:any[]; outputs:any[]; revenue:any[]; setting:any; events:any[]; finance:{month:string;monthRevenue:number;pool:number;salaries:any[]} };

async function fetchJson(url:string, init?:RequestInit){ const r=await fetch(url,init); const text=await r.text(); let data:any=null; try{ data=text?JSON.parse(text):null; }catch{ data=text; } if(!r.ok){ const message=typeof data?.error==='string'?data.error:data?.error?'Request failed. Check the fields and try again.':String(data||'Request failed'); throw new Error(message); } return data; }
function statusTone(status:string){ if(status==='working') return 'bg-[#e7efe8] text-[#41634a]'; if(status==='waiting'||status==='waiting_boss'||status==='qa') return 'bg-[#f6ead2] text-[#7c5410]'; if(status==='blocked') return 'bg-[#f3ded8] text-[#8a3b2a]'; if(status==='done') return 'bg-[#e7efe8] text-[#41634a]'; return 'bg-[#eceee9] text-[#68736d]'; }
function pretty(s:string){ return s.replaceAll('_',' '); }

function AgentFace({agent,size=64}:{agent:Agent;size?:number}){
  const src=agent.id==='max'?'/agents/max.webp':agent.id==='kai'?'/agents/kai.webp':null;
  if(src) return <img src={src} alt={`${agent.name} face`} width={size} height={size} className="shrink-0 rounded-full object-cover object-top ring-2 ring-white" style={{width:size,height:size}} />;
  const initials=agent.name.split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase();
  return <div aria-label={`${agent.name} placeholder face`} className="grid shrink-0 place-items-center rounded-full bg-[#e8e4d8] font-semibold text-[#5c5546] ring-2 ring-white" style={{width:size,height:size,fontSize:Math.max(14,size*0.32)}}>{initials}</div>;
}

function Dropdown({value,options,onValueChange,label,className=''}:{value:string;options:{value:string;label:string}[];onValueChange:(value:string)=>void;label:string;className?:string}){
  const [open,setOpen]=useState(false);
  const ref=useRef<HTMLDivElement>(null);
  const selected=options.find(o=>o.value===value)??options[0];
  useEffect(()=>{
    const close=(event:MouseEvent)=>{ if(ref.current && !ref.current.contains(event.target as unknown as globalThis.Node)) setOpen(false); };
    document.addEventListener('mousedown',close);
    return ()=>document.removeEventListener('mousedown',close);
  },[]);
  return <div ref={ref} className={`relative ${className}`}>
    <button type="button" aria-label={label} aria-haspopup="listbox" aria-expanded={open} onClick={()=>setOpen(v=>!v)} onKeyDown={e=>{if(e.key==='Escape')setOpen(false);}} className="flex h-10 w-full items-center justify-between gap-2 rounded-xl border border-[#d9ddd8] bg-white px-3 text-left text-sm shadow-[0_1px_2px_rgba(23,32,43,0.04)] outline-none transition hover:border-[#b9c0b8] focus-visible:ring-2 focus-visible:ring-[#8aa0c2]">
      <span className="truncate">{selected?.label}</span><ChevronDown className={`h-4 w-4 shrink-0 text-[#68736d] transition ${open?'rotate-180':''}`} />
    </button>
    {open&&<div role="listbox" aria-label={label} className="absolute left-0 right-0 top-[calc(100%+6px)] z-50 max-h-64 overflow-auto rounded-xl border border-[#d9ddd8] bg-white p-1 shadow-[0_18px_45px_rgba(23,32,43,0.14)]">
      {options.map(option=><button key={option.value} type="button" role="option" aria-selected={option.value===value} onClick={()=>{onValueChange(String(option.value));setOpen(false);}} className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm outline-none focus-visible:bg-[#f0f1ec] ${option.value===value?'bg-[#eef2f7] font-medium text-[#243b6b]':'text-[#17202b] hover:bg-[#f0f1ec]'}`}>
        <span>{option.label}</span>{option.value===value&&<Check className="h-4 w-4" />}
      </button>)}
    </div>}
  </div>;
}


function attachmentIcon(type:string){ if(type==='image') return ImageIcon; if(type==='pdf'||type==='doc'||type==='file') return FileText; if(type==='sheet') return Table2; if(type==='form') return FormInput; if(type==='space') return LayoutDashboard; return Globe2; }
function AttachmentList({attachments,compact=false}:{attachments?:Attachment[];compact?:boolean}){
  if(!attachments?.length) return null;
  return <div className="mt-3 space-y-3">{attachments.map(att=>{
    const Icon=attachmentIcon(att.type);
    const canFrame=['website','form','pdf','space'].includes(att.type) && (att.url.startsWith('/')||att.url.startsWith('https://')||att.url.startsWith('http://'));
    return <div key={att.id} className="overflow-hidden rounded-2xl border border-[#d9ddd8] bg-[#fbfbf8]">
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5">
        <div className="flex min-w-0 items-center gap-2"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white ring-1 ring-[#d9ddd8]"><Icon className="h-4 w-4 text-[#41634a]" /></span><div className="min-w-0"><div className="truncate text-sm font-medium">{att.title}</div><div className="text-xs capitalize text-[#68736d]">{att.type} · {att.createdBy}</div></div></div>
        <a href={att.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-full bg-[#17202b] px-3 py-1.5 text-xs font-medium text-white">Open <ExternalLink className="h-3.5 w-3.5" /></a>
      </div>
      {!compact && att.type==='image' && <img src={att.url} alt={att.title} className="max-h-[420px] w-full object-contain bg-white" loading="lazy" />}
      {!compact && canFrame && <iframe title={att.title} src={att.url} className="h-[360px] w-full border-t border-[#e3e6e0] bg-white" loading="lazy" sandbox="allow-scripts allow-forms allow-popups allow-same-origin" />}
      {!compact && !canFrame && att.type!=='image' && <div className="border-t border-[#e3e6e0] px-3 py-2 text-xs text-[#68736d] break-all">{att.url}</div>}
    </div>;
  })}</div>;
}
function AddAttachment({approvalId,onDone}:{approvalId:string;onDone:()=>void}){
  const [open,setOpen]=useState(false); const [title,setTitle]=useState(''); const [url,setUrl]=useState(''); const [type,setType]=useState('link');
  const add=useMutation({mutationFn:()=>fetchJson('/api/attachments',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({approvalId,title,url,type,createdBy:'Max'})}),onSuccess:()=>{setTitle('');setUrl('');setOpen(false);onDone();}});
  if(!open) return <button onClick={()=>setOpen(true)} className="mt-3 inline-flex items-center gap-1 rounded-full border border-[#d9ddd8] bg-white px-3 py-1.5 text-xs font-medium"><Paperclip className="h-3.5 w-3.5" />Attach</button>;
  return <div className="mt-3 grid gap-2 rounded-2xl border border-[#d9ddd8] bg-[#fbfbf8] p-3">
    <input value={title} onChange={e=>setTitle(e.target.value)} placeholder="Attachment title" className="rounded-lg border border-[#d9ddd8] bg-white px-3 py-2 text-sm" />
    <input value={url} onChange={e=>setUrl(e.target.value)} placeholder="https:// link or /reports/file.html" className="rounded-lg border border-[#d9ddd8] bg-white px-3 py-2 text-sm" />
    <div className="grid grid-cols-[1fr_auto_auto] gap-2"><Dropdown label="Attachment type" value={type} onValueChange={v=>setType(String(v))} options={['website','form','pdf','space','image','doc','sheet','file','link'].map(v=>({value:v,label:v}))} /><button disabled={!title.trim()||!url.trim()||add.isPending} onClick={()=>add.mutate()} className="rounded-lg bg-[#243b6b] px-3 py-2 text-sm text-white disabled:opacity-40">Add</button><button onClick={()=>setOpen(false)} className="rounded-lg border border-[#d9ddd8] bg-white px-3 py-2 text-sm">Cancel</button></div>
    {add.isError&&<p role="alert" className="text-sm text-[#8a3b2a]">{(add.error as Error).message}</p>}
  </div>;
}

function AgentNode({data,selected}:NodeProps){
  const a=data.agent as Agent;
  const isMax=a.id==='max'; const future=a.kind==='future';
  return <div className={`w-[210px] rounded-[22px] border bg-white px-4 pb-3 pt-4 text-[#17202b] shadow-[0_18px_48px_rgba(23,32,43,0.09)] transition-[border-color,box-shadow,outline-color] duration-200 ${isMax?'border-[#243b6b] ring-1 ring-[#243b6b]/20':future?'border-dashed border-[#c7ccc4]':'border-[#d9ddd8]'} ${selected?'outline outline-2 outline-offset-2 outline-[#8aa0c2]':''}`}>
    <Handle type="target" position={Position.Top} className="!h-2 !w-2 !border-0 !bg-transparent opacity-0" />
    <div className="flex flex-col items-center text-center">
      <div className="relative"><AgentFace agent={a} size={isMax?82:72} /><span className={`absolute bottom-1 right-1 h-3.5 w-3.5 rounded-full border-2 border-white ${a.status==='working'?'bg-[#5f7d67]':a.status==='blocked'?'bg-[#b15c45]':a.status==='offline'?'bg-[#aeb6af]':'bg-[#c69a3a]'}`} /></div>
      <div className="mt-2 text-[16px] font-semibold leading-tight">{a.name}</div>
      <div className="mt-0.5 text-[11px] leading-tight text-[#68736d]">{a.role}</div>
      <span className={`mt-2 rounded-full px-2 py-0.5 text-[10px] font-medium ${statusTone(a.status)}`}>{pretty(a.status)}</span>
    </div>
    <div className="mt-3 line-clamp-2 min-h-[28px] text-center text-[11px] leading-snug text-[#68736d]">{a.currentWork}</div>
    {a.salaryTarget>0 && <div className="tabular mt-3 border-t border-[#eceee9] pt-2 text-center text-[11px] text-[#68736d]">{agentCredits(a.salaryTarget)}</div>}
    <Handle type="source" position={Position.Bottom} className="!h-2 !w-2 !border-0 !bg-transparent opacity-0" />
  </div>;
}

function SmoothEdge({id,sourceX,sourceY,targetX,targetY,sourcePosition,targetPosition,markerEnd,data}:EdgeProps){
  const [path,labelX,labelY]=getBezierPath({sourceX,sourceY,sourcePosition,targetX,targetY,targetPosition,curvature:0.42});
  const active=Boolean(data?.active); const dimmed=Boolean(data?.dimmed); const future=Boolean(data?.future);
  const stroke=active?'#41634a':future?'#c7ccc4':'#9aa79d';
  return <>
    <path d={path} fill="none" stroke="transparent" strokeWidth={18} className="react-flow__edge-interaction" />
    <BaseEdge id={id} path={path} markerEnd={markerEnd} style={{stroke,strokeWidth:active?2.6:1.8,strokeLinecap:'round',strokeDasharray:future?'2 7':'7 9',opacity:dimmed?0.28:0.92,transition:'opacity 180ms ease, stroke 180ms ease, stroke-width 180ms ease'}} />
    {!future&&<circle r={active?4:3} fill={active?'#41634a':'#7f9687'} opacity={dimmed?0.18:0.9}>
      <animateMotion dur={active?'2.2s':'3.4s'} repeatCount="indefinite" path={path} />
    </circle>}
    {active&&<EdgeLabelRenderer><div className="nodrag nopan pointer-events-none absolute rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-medium text-[#41634a] shadow-sm ring-1 ring-[#d9ddd8]" style={{transform:`translate(-50%,-50%) translate(${labelX}px,${labelY}px)`}}>live</div></EdgeLabelRenderer>}
  </>;
}
const edgeTypes={smooth:SmoothEdge};

const nodeTypes={agent:AgentNode};

export default function Dashboard(){
  const queryClient=useQueryClient();
  const {selectedAgentId,setSelectedAgentId,tab,setTab}=useUiStore();
  const [live,setLive]=useState('connecting');
  const [instruction,setInstruction]=useState('');
  const [title,setTitle]=useState('');
  const [assignee,setAssignee]=useState('kai');
  const [poolPercent,setPoolPercent]=useState('30');
  const [revenueAmount,setRevenueAmount]=useState('');
  const [revenueLabel,setRevenueLabel]=useState('');
  const [newAgentName,setNewAgentName]=useState('');
  const [newAgentRole,setNewAgentRole]=useState('');
  const [jobSearch,setJobSearch]=useState('');
  const [jobFilter,setJobFilter]=useState('all');
  const [priority,setPriority]=useState('normal');
  const [dueLabel,setDueLabel]=useState('');
  const [hoveredEdgeId,setHoveredEdgeId]=useState<string|null>(null);
  const [attachTitle,setAttachTitle]=useState(''); const [attachUrl,setAttachUrl]=useState(''); const [attachType,setAttachType]=useState('link');

  const stateQ=useQuery<State>({queryKey:['state'],queryFn:()=>fetchJson('/api/state')});
  const todoQ=useQuery({queryKey:['todoist'],queryFn:()=>fetchJson('/api/todoist')});

  useEffect(()=>{
    const source=new EventSource('/api/events/stream');
    source.onmessage=(event)=>{ const data=JSON.parse(event.data); setLive(data.type==='event'?'live update received':'live'); if(data.type==='event') queryClient.invalidateQueries({queryKey:['state']}); };
    source.onerror=()=>setLive('reconnecting');
    return ()=>source.close();
  },[queryClient]);

  useEffect(()=>{ if(stateQ.data?.setting?.poolPercent) setPoolPercent(String(stateQ.data.setting.poolPercent)); },[stateQ.data?.setting?.poolPercent]);

  const invalidate=()=>queryClient.invalidateQueries({queryKey:['state']});
  const createJob=useMutation({mutationFn:()=>fetchJson('/api/jobs',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({title,instruction,assigneeId:assignee,priority,dueLabel,attachment:attachUrl.trim()?{title:attachTitle.trim()||title,url:attachUrl.trim(),type:attachType,createdBy:'Aman'}:undefined})}),onSuccess:()=>{setTitle('');setInstruction('');setDueLabel('');setAttachTitle('');setAttachUrl('');invalidate();}});
  const patchJob=useMutation({mutationFn:({id,state}:{id:string;state:string})=>fetchJson(`/api/jobs/${id}`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({state})}),onSuccess:invalidate});
  const decide=useMutation({mutationFn:({id,state}:{id:string;state:string})=>fetchJson(`/api/approvals/${id}`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({state})}),onSuccess:invalidate});
  const saveSalary=useMutation({mutationFn:()=>fetchJson('/api/salary',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({poolPercent:Number(poolPercent),month:stateQ.data?.finance.month||'2026-12',revenueLabel,revenueAmount:revenueAmount?Number(revenueAmount):undefined})}),onSuccess:()=>{setRevenueAmount('');setRevenueLabel('');invalidate();}});
  const moveAgent=useMutation({mutationFn:({id,x,y}:{id:string;x:number;y:number})=>fetchJson(`/api/agents/${id}`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({x,y})}),onSuccess:invalidate});
  const addAgent=useMutation({mutationFn:()=>fetchJson('/api/agents',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:newAgentName,role:newAgentRole,salaryTarget:3000})}),onSuccess:()=>{setNewAgentName('');setNewAgentRole('');invalidate();}});

  const data=stateQ.data;
  const selected=data?.agents.find(a=>a.id===selectedAgentId) ?? data?.agents.find(a=>a.id==='max');
  const waiting=data?.approvals.filter(a=>a.state==='waiting') ?? [];
  const workingJobs=data?.jobs.filter(j=>['working','accepted','instructed'].includes(j.state)) ?? [];
  const waitingJobs=data?.jobs.filter(j=>['waiting_boss','qa'].includes(j.state)) ?? [];
  const blockedJobs=data?.jobs.filter(j=>j.state==='blocked') ?? [];
  const visibleJobs=(data?.jobs??[]).filter(job=>(jobFilter==='all'||job.state===jobFilter)&&(`${job.title} ${job.instruction} ${job.assignee.name}`.toLowerCase().includes(jobSearch.toLowerCase())));
  const selectedJobs=selected?data?.jobs.filter(j=>j.assignee.id===selected.id).slice(0,4)??[]:[];
  const selectedMessages=selected?data?.messages.filter(m=>m.agentId===selected.id||m.fromName===selected.name||m.toName===selected.name).slice(0,4)??[]:[];
  const selectedOutputs=selected?data?.outputs.filter(o=>o.agent?.id===selected.id).slice(0,3)??[]:[];

  const nodes:Node[]=useMemo(()=> (data?.agents??[]).map(a=>({id:a.id,type:'agent',position:{x:a.x,y:a.y},data:{agent:a},selected:a.id===selectedAgentId,draggable:true})),[data,selectedAgentId]);
  const edges:Edge[]=useMemo(()=>{
    if(!data) return [];
    const makeEdge=(id:string,source:string,target:string,future=false):Edge=>{
      const connected=selectedAgentId===source||selectedAgentId===target;
      const active=hoveredEdgeId===id||connected;
      return {id,source,target,type:'smooth',animated:false,markerEnd:{type:MarkerType.ArrowClosed,color:active?'#41634a':'#9aa79d',width:16,height:16},data:{active,dimmed:Boolean(hoveredEdgeId&&hoveredEdgeId!==id),future},interactionWidth:24};
    };
    const base:Edge[]=[makeEdge('aman-max','aman','max'),makeEdge('max-kai','max','kai')];
    data.agents.filter(a=>a.kind==='future').forEach(a=>base.push(makeEdge(`max-${a.id}`,'max',a.id,true)));
    data.agents.filter(a=>a.kind==='agent'&&a.id!=='kai').forEach(a=>base.push(makeEdge(`max-${a.id}`,'max',a.id)));
    return base;
  },[data,hoveredEdgeId,selectedAgentId]);

  if(stateQ.isLoading) return <main className="grid min-h-screen place-items-center text-sm text-[#68736d]">Loading Agent Company…</main>;
  if(stateQ.error || !data) return <main className="mx-auto max-w-xl p-8"><h1 className="text-xl font-semibold">Database not ready</h1><p className="mt-2 text-sm text-[#68736d]">Run npm run db:setup, then refresh.</p></main>;

  const tabs=[['jobs','Jobs',BriefcaseBusiness],['threads','Threads',MessageSquareText],['approvals',`Approvals ${waiting.length?`(${waiting.length})`:''}`,ShieldCheck],['salary','Agent Credits',CircleDollarSign],['todoist','Todoist',ListTodo],['outputs','Outputs',Inbox],['events','Events',Radio]] as const;

  return <main className="min-h-screen">
    <header className="border-b border-[#d9ddd8] bg-[#fbfbf8]/90 px-4 py-4 backdrop-blur md:px-7">
      <div className="mx-auto flex max-w-[1500px] flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em]">Agent Company</h1>
          <p className="text-sm text-[#68736d]">{workingJobs.length} working · {waitingJobs.length+waiting.length} waiting · {blockedJobs.length} blocked</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="rounded-full bg-[#e7efe8] px-3 py-1 text-[#41634a]"><Radio className="mr-1 inline h-3.5 w-3.5" />{live}</span>
          <span className="tabular rounded-full bg-white px-3 py-1 ring-1 ring-[#d9ddd8]">Dec revenue {rupees(data.finance.monthRevenue)}</span>
          <span className="tabular rounded-full bg-white px-3 py-1 ring-1 ring-[#d9ddd8]">Pool {agentCredits(data.finance.pool)}</span>
          <button onClick={async()=>{await fetch('/api/auth/logout',{method:'POST'}); window.location.assign('/login');}} className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 ring-1 ring-[#d9ddd8] transition hover:bg-[#f0f1ec]"><LogOut className="h-3.5 w-3.5" />Log out</button>
        </div>
      </div>
    </header>

    <section className="mx-auto grid max-w-[1500px] gap-0 lg:grid-cols-[minmax(0,1fr)_390px]">
      <div className="min-w-0 border-b border-[#d9ddd8] lg:border-b-0 lg:border-r">
        <div className="h-[500px] min-h-[440px] bg-[#f3f4ef] sm:h-[560px] md:h-[640px]">
          <ReactFlow nodes={nodes} edges={edges} nodeTypes={nodeTypes} edgeTypes={edgeTypes} fitView fitViewOptions={{padding:0.22,duration:650}} minZoom={0.28} maxZoom={1.45} panOnScroll zoomOnScroll zoomOnPinch panOnDrag nodesDraggable nodesConnectable={false} elevateEdgesOnSelect connectionLineType={"bezier" as any} defaultEdgeOptions={{type:'smooth'}} onNodeClick={(_,node)=>{setSelectedAgentId(node.id); if(node.id==='kai'||node.id==='max') setAssignee(node.id);}} onNodeDragStop={(_,node)=>moveAgent.mutate({id:node.id,x:node.position.x,y:node.position.y})} onEdgeMouseEnter={(_,edge)=>setHoveredEdgeId(edge.id)} onEdgeMouseLeave={()=>setHoveredEdgeId(null)} proOptions={{hideAttribution:true}}>
            <Background color="#dfe3dc" gap={30} size={1.15} />
            <Controls showInteractive={false} position="bottom-left" />
            <MiniMap pannable zoomable position="bottom-right" nodeColor={(node)=>node.id==='max'?'#41634a':node.id==='kai'?'#8aa0c2':'#c7ccc4'} maskColor="rgba(247,247,244,0.72)" className="!hidden !rounded-2xl !border !border-[#d9ddd8] !bg-white/85 !shadow-[0_14px_36px_rgba(23,32,43,0.10)] md:!block" />
          </ReactFlow>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#d9ddd8] bg-[#fbfbf8] px-4 py-3 text-sm md:px-6">
          <div className="flex flex-wrap gap-2"><span className="rounded-full bg-[#e7efe8] px-2.5 py-1 text-[#41634a]">{workingJobs.length} working</span><span className="rounded-full bg-[#f6ead2] px-2.5 py-1 text-[#7c5410]">{waitingJobs.length+waiting.length} waiting</span><span className="rounded-full bg-[#f3ded8] px-2.5 py-1 text-[#8a3b2a]">{blockedJobs.length} blocked</span></div>
          <div className="text-[#68736d]">Click a face to inspect. Drag to arrange.</div>
        </div>

        <div className="border-t border-[#d9ddd8] bg-[#fbfbf8] px-4 py-3 md:px-6"><div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm"><span className="font-semibold">Recent activity</span>{data.events.slice(0,3).map(e=><span key={e.id} className="text-[#68736d]"><span className="font-medium text-[#17202b]">{e.actor}</span> · {e.title}</span>)}</div></div>
        <div className="bg-white px-4 py-5 md:px-6">
          <div className="no-scrollbar flex gap-1 overflow-x-auto border-b border-[#e3e6e0] pb-2">
            {tabs.map(([id,label,Icon])=><button key={id} onClick={()=>setTab(id)} className={`flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-sm ${tab===id?'bg-[#17202b] text-white':'text-[#68736d] hover:bg-[#f0f1ec]'}`}><Icon className="h-4 w-4" />{label}</button>)}
          </div>
          <motion.div key={tab} initial={{opacity:0,y:4}} animate={{opacity:1,y:0}} transition={{duration:0.18}} className="pt-4">
            {tab==='jobs' && <div>
              <div className="mb-3 grid gap-2 sm:grid-cols-[1fr_190px]">
                <label className="relative block"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#68736d]" /><input value={jobSearch} onChange={e=>setJobSearch(e.target.value)} placeholder="Search jobs" className="h-10 w-full rounded-xl border border-[#d9ddd8] bg-white pl-9 pr-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-[#8aa0c2]" /></label>
                <Dropdown label="Filter jobs by state" value={jobFilter} onValueChange={setJobFilter} options={[{value:'all',label:'All states'},...['instructed','accepted','working','qa','waiting_boss','done','blocked','parked'].map(state=>({value:state,label:pretty(state)}))]} />
              </div>
              {patchJob.isError&&<p role="alert" className="mb-3 rounded-xl bg-[#f3ded8] px-3 py-2 text-sm text-[#8a3b2a]">{(patchJob.error as Error).message}</p>}
              {visibleJobs.length===0?<div className="rounded-xl border border-dashed border-[#c7ccc4] p-5 text-sm text-[#68736d]">No jobs match this view.</div>:<div className="divide-y divide-[#eceee9]">{visibleJobs.map(job=><div key={job.id} className="grid gap-3 py-3 md:grid-cols-[1fr_180px] md:items-start"><div><div className="font-medium">{job.title}</div><div className="mt-1 text-sm text-[#68736d]">{job.instruction}</div><div className="mt-2 flex flex-wrap gap-2 text-xs"><span className={`rounded-full px-2 py-0.5 ${statusTone(job.state)}`}>{pretty(job.state)}</span><span className="rounded-full bg-[#eceee9] px-2 py-0.5 text-[#68736d]">{job.assignee.name}</span>{job.dueLabel&&<span className="rounded-full bg-[#f6ead2] px-2 py-0.5 text-[#7c5410]">{job.dueLabel}</span>}</div><AttachmentList attachments={job.attachments} compact /></div><Dropdown label={`State for ${job.title}`} value={job.state} onValueChange={state=>patchJob.mutate({id:job.id,state:String(state)})} options={['instructed','accepted','working','qa','waiting_boss','done','blocked','parked'].map(state=>({value:state,label:pretty(state)}))} /></div>)}</div>}
            </div>}
            {tab==='threads' && (data.messages.length===0?<div className="rounded-xl border border-dashed border-[#c7ccc4] p-5 text-sm text-[#68736d]">No messages yet.</div>:<div className="space-y-3">{data.messages.map(m=><div key={m.id} className="grid grid-cols-[110px_1fr] gap-3 border-b border-[#eceee9] pb-3 text-sm"><div className="text-[#68736d]"><span className="font-medium text-[#17202b]">{m.fromName}</span> → {m.toName}<div className="text-xs">{m.kind}</div></div><div>{m.body}<AttachmentList attachments={m.attachments} compact /></div></div>)}</div>)}
            {tab==='approvals' && <div className="divide-y divide-[#eceee9]">{data.approvals.map(a=><div key={a.id} className="grid gap-3 py-4 lg:grid-cols-[minmax(0,1fr)_auto]"><div className="min-w-0"><div className="font-medium">{a.title}</div><div className="mt-1 text-sm text-[#68736d]">{a.detail}</div><span className={`mt-2 inline-block rounded-full px-2 py-0.5 text-xs ${statusTone(a.state==='waiting'?'waiting':a.state)}`}>{a.state}</span>{a.job?.assignee&&<span className="ml-2 text-xs text-[#68736d]">{a.job.assignee.name}</span>}<AttachmentList attachments={a.attachments} />{a.state==='waiting'&&(!a.attachments?.length)&&<p className="mt-3 rounded-xl bg-[#f6ead2] px-3 py-2 text-sm text-[#7c5410]">No attachment yet. Add the report or output before deciding.</p>}<AddAttachment approvalId={a.id} onDone={invalidate} /></div>{a.state==='waiting'&&<div className="flex gap-2"><button onClick={()=>decide.mutate({id:a.id,state:'approved'})} className="rounded-lg bg-[#243b6b] px-3 py-2 text-sm text-white"><Check className="mr-1 inline h-4 w-4" />Approve</button><button onClick={()=>decide.mutate({id:a.id,state:'parked'})} className="rounded-lg border border-[#d9ddd8] px-3 py-2 text-sm"><Pause className="mr-1 inline h-4 w-4" />Park</button><button onClick={()=>decide.mutate({id:a.id,state:'rejected'})} className="rounded-lg border border-[#d9ddd8] px-3 py-2 text-sm"><X className="mr-1 inline h-4 w-4" />Reject</button></div>}</div>)}</div>}
            {tab==='salary' && <div>
              <div className="grid gap-4 md:grid-cols-3">
                <div><div className="text-xs uppercase tracking-wide text-[#68736d]">Revenue {data.finance.month}</div><div className="tabular mt-1 text-3xl font-semibold">{rupees(data.finance.monthRevenue)}</div></div>
                <div><div className="text-xs uppercase tracking-wide text-[#68736d]">Agent Credits pool</div><div className="tabular mt-1 text-3xl font-semibold">{agentCredits(data.finance.pool)}</div><div className="text-sm text-[#68736d]">{data.setting?.poolPercent}% of revenue · ₹1 allocated = 1 AC</div></div>
                <div><div className="text-xs uppercase tracking-wide text-[#68736d]">Rule</div><div className="mt-1 text-sm leading-relaxed text-[#68736d]">No revenue, no Agent Credits. Bonus only at performance 85+.</div></div>
              </div>
              <div className="mt-5 divide-y divide-[#eceee9]">{data.finance.salaries.map(s=><div key={s.agentId} className="grid gap-2 py-3 md:grid-cols-[160px_1fr_180px] md:items-center"><div className="font-medium">{s.name}</div><div className="h-2 overflow-hidden rounded-full bg-[#eceee9]"><div className="h-full rounded-full bg-[#5f7d67]" style={{width:`${s.progress}%`}} /></div><div className="tabular text-sm text-[#68736d]">{agentCredits(s.earned)} of {agentCredits(s.target)} · bonus {agentCredits(s.bonus)}</div></div>)}</div>
              <div className="mt-6 border-t border-[#e3e6e0] pt-4"><h3 className="font-semibold">Ledger</h3><div className="mt-2 divide-y divide-[#eceee9] text-sm">{data.revenue.filter((r:any)=>r.month===data.finance.month).map((r:any)=><div key={r.id} className="flex flex-wrap justify-between gap-2 py-2.5"><span>{r.label}</span><span className="tabular text-[#68736d]">{rupees(r.amount)} → {agentCredits(r.amount*(data.setting?.poolPercent??30)/100)}</span></div>)}{data.finance.salaries.map((entry:any)=><div key={entry.agentId} className="flex flex-wrap justify-between gap-2 py-2.5"><span>{entry.name}</span><span className="tabular text-[#68736d]">earned {agentCredits(entry.earned)} · bonus {agentCredits(entry.bonus)}</span></div>)}</div></div>
              <div className="mt-5 grid gap-2 md:grid-cols-[140px_1fr_160px_auto]">
                <input value={poolPercent} onChange={e=>setPoolPercent(e.target.value)} inputMode="decimal" className="rounded-lg border border-[#d9ddd8] px-3 py-2" aria-label="Pool percent" />
                <input value={revenueLabel} onChange={e=>setRevenueLabel(e.target.value)} placeholder="New revenue label" className="rounded-lg border border-[#d9ddd8] px-3 py-2" />
                <input value={revenueAmount} onChange={e=>setRevenueAmount(e.target.value)} placeholder="Amount ₹" inputMode="decimal" className="rounded-lg border border-[#d9ddd8] px-3 py-2" />
                <button onClick={()=>saveSalary.mutate()} className="rounded-lg bg-[#17202b] px-4 py-2 text-white">Save</button>
              </div>
            </div>}
            {tab==='todoist' && <div>{todoQ.data?.connected ? <div className="divide-y divide-[#eceee9]">{todoQ.data.tasks.map((t:any)=><div key={t.id} className="flex justify-between gap-3 py-2.5 text-sm"><span>{t.content}</span><span className="text-[#68736d]">{t.due||''}</span></div>)}</div> : <div className="rounded-xl border border-dashed border-[#c7ccc4] p-4 text-sm text-[#68736d]"><ListTodo className="mb-2 h-5 w-5" />{todoQ.data?.message||'Todoist not connected yet.'}<div className="mt-2">Add <code>TODOIST_API_TOKEN</code> to local <code>.env</code>, restart, and your tasks appear here beside agent work.</div></div>}</div>}
            {tab==='outputs' && (data.outputs.length===0?<div className="rounded-xl border border-dashed border-[#c7ccc4] p-5 text-sm text-[#68736d]">No outputs yet.</div>:<div className="divide-y divide-[#eceee9]">{data.outputs.map(o=><div key={o.id} className="py-3"><div className="font-medium">{o.title}</div><div className="mt-1 text-sm text-[#68736d]">{o.summary}</div><div className="mt-1 text-xs text-[#68736d]">{o.agent?.name||'Company'} · {o.kind}</div><AttachmentList attachments={o.attachments} /></div>)}</div>)}
            {tab==='events' && (data.events.length===0?<div className="rounded-xl border border-dashed border-[#c7ccc4] p-5 text-sm text-[#68736d]">No events yet.</div>:<div className="divide-y divide-[#eceee9]">{data.events.map(e=><div key={e.id} className="grid gap-1 py-2.5 text-sm md:grid-cols-[150px_1fr]"><div className="text-[#68736d]">{new Date(e.createdAt).toLocaleString('en-IN')}</div><div><span className="font-medium">{e.actor}</span> · {e.title}{e.detail&&<div className="text-[#68736d]">{e.detail}</div>}</div></div>)}</div>)}
          </motion.div>
        </div>
      </div>

      <aside className="bg-[#fbfbf8] px-4 py-5 md:px-6">
        {selected && <motion.div key={selected.id} initial={{opacity:0,x:8}} animate={{opacity:1,x:0}} transition={{duration:0.18}}>
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3"><AgentFace agent={selected} size={76} /><div><h2 className="text-2xl font-semibold">{selected.name}</h2><p className="text-sm text-[#68736d]">{selected.role}</p></div></div>
            <span className={`rounded-full px-2.5 py-1 text-xs ${statusTone(selected.status)}`}>{selected.status}</span>
          </div>
          <div className="mt-5 border-y border-[#d9ddd8] py-4">
            <div className="text-xs uppercase tracking-wide text-[#68736d]">Current work</div>
            <p className="mt-1 leading-relaxed">{selected.currentWork}</p>
            <p className="mt-3 text-sm leading-relaxed text-[#68736d]">{selected.permissions}</p>
          </div>
          <div className="grid grid-cols-3 gap-3 py-4 text-center">
            {[['Performance',selected.performanceScore],['Proactive',selected.proactiveScore],['Quality',selected.qualityScore]].map(([label,value])=><div key={label as string}><div className="tabular text-2xl font-semibold">{value}</div><div className="text-xs text-[#68736d]">{label}</div></div>)}
          </div>
          {selected.salaryTarget>0 && <div className="rounded-xl bg-white p-4 ring-1 ring-[#d9ddd8]"><div className="flex items-center justify-between"><span className="text-sm text-[#68736d]">Target</span><span className="tabular font-semibold">{agentCredits(selected.salaryTarget)}</span></div><div className="mt-2 text-sm text-[#68736d]">Bonus needs performance 85+.</div></div>}
        <div className="mt-5 space-y-5">
            <div><h3 className="text-sm font-semibold">Recent jobs</h3>{selectedJobs.length===0?<p className="mt-1 text-sm text-[#68736d]">No jobs yet.</p>:<div className="mt-2 divide-y divide-[#e3e6e0]">{selectedJobs.map(job=><div key={job.id} className="flex items-center justify-between gap-2 py-2 text-sm"><span>{job.title}</span><span className={`rounded-full px-2 py-0.5 text-xs ${statusTone(job.state)}`}>{pretty(job.state)}</span></div>)}</div>}</div>
            <div><h3 className="text-sm font-semibold">Recent messages</h3>{selectedMessages.length===0?<p className="mt-1 text-sm text-[#68736d]">No messages yet.</p>:<div className="mt-2 space-y-2">{selectedMessages.map(m=><p key={m.id} className="text-sm leading-relaxed"><span className="font-medium">{m.fromName}:</span> <span className="text-[#68736d]">{m.body}</span></p>)}</div>}</div>
            <div><h3 className="text-sm font-semibold">Outputs</h3>{selectedOutputs.length===0?<p className="mt-1 text-sm text-[#68736d]">No outputs yet.</p>:<div className="mt-2 space-y-2">{selectedOutputs.map(o=><div key={o.id} className="text-sm"><div className="font-medium">{o.title}</div><div className="text-[#68736d]">{o.summary}</div><AttachmentList attachments={o.attachments} compact /></div>)}</div>}</div>
          </div>
        </motion.div>}

        <section className="mt-7 border-t border-[#d9ddd8] pt-5">
          <h3 className="flex items-center gap-2 font-semibold"><Sparkles className="h-4 w-4" /> Instruct</h3>
          
          <div className="mt-3 space-y-2">
            <Dropdown label="Choose agent" value={assignee} onValueChange={value=>setAssignee(String(value))} options={data.agents.filter(a=>a.kind==='chief'||a.kind==='agent').map(a=>({value:a.id,label:`${a.name} · ${a.role}`}))} />
            <input value={title} onChange={e=>setTitle(e.target.value)} placeholder="Job title" className="w-full rounded-lg border border-[#d9ddd8] bg-white px-3 py-2.5" />
            <div className="grid grid-cols-2 gap-2"><Dropdown label="Priority" value={priority} onValueChange={value=>setPriority(String(value))} options={[{value:'low',label:'Low priority'},{value:'normal',label:'Normal priority'},{value:'high',label:'High priority'}]} /><input value={dueLabel} onChange={e=>setDueLabel(e.target.value)} placeholder="Due label" className="rounded-lg border border-[#d9ddd8] bg-white px-3 py-2.5" /></div>
            <div className="grid gap-2 rounded-2xl border border-dashed border-[#c7ccc4] bg-white/60 p-3"><div className="flex items-center gap-2 text-sm font-medium"><Paperclip className="h-4 w-4" />Attachment optional</div><input value={attachTitle} onChange={e=>setAttachTitle(e.target.value)} placeholder="Attachment title" className="rounded-lg border border-[#d9ddd8] bg-white px-3 py-2 text-sm" /><input value={attachUrl} onChange={e=>setAttachUrl(e.target.value)} placeholder="https:// link or /reports/file.html" className="rounded-lg border border-[#d9ddd8] bg-white px-3 py-2 text-sm" /><Dropdown label="Attachment type" value={attachType} onValueChange={v=>setAttachType(String(v))} options={['website','form','pdf','space','image','doc','sheet','file','link'].map(v=>({value:v,label:v}))} /></div>
            <textarea value={instruction} onChange={e=>setInstruction(e.target.value)} placeholder="Exact instruction, scope, deadline, what not to do" rows={5} className="w-full resize-none rounded-lg border border-[#d9ddd8] bg-white px-3 py-2.5" />
            <button disabled={!title.trim()||!instruction.trim()||createJob.isPending} onClick={()=>createJob.mutate()} className="w-full rounded-lg bg-[#243b6b] px-4 py-2.5 font-medium text-white disabled:opacity-40">{createJob.isPending?'Sending…':'Send instruction'}</button>
            {createJob.isSuccess&&<p className="text-sm text-[#41634a]">Instruction saved.</p>}{createJob.isError&&<p role="alert" className="rounded-xl bg-[#f3ded8] px-3 py-2 text-sm text-[#8a3b2a]">{(createJob.error as Error).message}</p>}
          </div>
        </section>

        <section className="mt-7 border-t border-[#d9ddd8] pt-5">
          <h3 className="flex items-center gap-2 font-semibold"><UserRound className="h-4 w-4" /> Add agent</h3>
          <div className="mt-3 space-y-2">
            <input value={newAgentName} onChange={e=>setNewAgentName(e.target.value)} placeholder="Agent name" className="w-full rounded-lg border border-[#d9ddd8] bg-white px-3 py-2.5" />
            <input value={newAgentRole} onChange={e=>setNewAgentRole(e.target.value)} placeholder="Role, example Sales Manager" className="w-full rounded-lg border border-[#d9ddd8] bg-white px-3 py-2.5" />
            <button disabled={!newAgentName.trim()||!newAgentRole.trim()||addAgent.isPending} onClick={()=>addAgent.mutate()} className="w-full rounded-lg border border-[#17202b] px-4 py-2.5 font-medium disabled:opacity-40"><Plus className="mr-1 inline h-4 w-4" />Add agent</button>
          </div>
        </section>

        
      </aside>
    </section>
  </main>;
}
