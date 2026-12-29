'use client';

import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Background, Controls, Handle, MarkerType, Position, ReactFlow, type Edge, type Node, type NodeProps } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { motion } from 'framer-motion';
import { BriefcaseBusiness, Check, CircleDollarSign, Clock3, Inbox, ListTodo, MessageSquareText, Pause, Plus, Radio, ShieldCheck, Sparkles, UserRound, X } from 'lucide-react';
import { useUiStore } from '@/lib/store';
import { rupees } from '@/lib/salary';

type Agent = { id:string; name:string; role:string; kind:string; status:string; currentWork:string; salaryTarget:number; salaryShare:number; performanceScore:number; proactiveScore:number; qualityScore:number; permissions:string; x:number; y:number };
type Job = { id:string; title:string; instruction:string; state:string; priority:string; dueLabel:string; assignee:Agent; createdAt:string };
type State = { agents:Agent[]; jobs:Job[]; messages:any[]; approvals:any[]; outputs:any[]; revenue:any[]; setting:any; events:any[]; finance:{month:string;monthRevenue:number;pool:number;salaries:any[]} };

async function fetchJson(url:string, init?:RequestInit){ const r=await fetch(url,init); if(!r.ok) throw new Error(await r.text()); return r.json(); }
function statusTone(status:string){ if(status==='working') return 'bg-[#e7efe8] text-[#41634a]'; if(status==='waiting'||status==='waiting_boss'||status==='qa') return 'bg-[#f6ead2] text-[#7c5410]'; if(status==='blocked') return 'bg-[#f3ded8] text-[#8a3b2a]'; if(status==='done') return 'bg-[#e7efe8] text-[#41634a]'; return 'bg-[#eceee9] text-[#68736d]'; }
function pretty(s:string){ return s.replaceAll('_',' '); }

function AgentNode({data,selected}:NodeProps){
  const a=data.agent as Agent;
  const isMax=a.id==='max'; const isBoss=a.id==='aman'; const future=a.kind==='future';
  return <div className={`w-[186px] rounded-[12px] border px-4 py-3 ${isMax?'border-[#243b6b] bg-[#243b6b] text-white':isBoss?'border-[#17202b] bg-[#17202b] text-white':future?'border-dashed border-[#c7ccc4] bg-[#fbfbf8] text-[#68736d]':'border-[#d9ddd8] bg-white text-[#17202b]'} ${selected?'outline outline-2 outline-offset-2 outline-[#8aa0c2]':''}`}>
    <Handle type="target" position={Position.Top} className="!bg-[#aeb6af]" />
    <div className="flex items-start justify-between gap-2">
      <div>
        <div className="text-[15px] font-medium leading-tight">{a.name}</div>
        <div className={`mt-1 text-[11px] leading-tight ${isMax||isBoss?'text-white/75':'text-[#68736d]'}`}>{a.role}</div>
      </div>
      <span className={`shrink-0 rounded-[4px] px-2 py-0.5 text-[10px] font-medium ${isMax||isBoss?'bg-white/15 text-white':statusTone(a.status)}`}>{a.status}</span>
    </div>
    <div className={`mt-3 text-[11px] leading-snug ${isMax||isBoss?'text-white/80':'text-[#68736d]'}`}>{a.currentWork}</div>
    {a.salaryTarget>0 && <div className={`tabular mt-3 border-t pt-2 text-[11px] ${isMax?'border-white/15 text-white/80':'border-[#eceee9] text-[#68736d]'}`}>Salary target {rupees(a.salaryTarget)}</div>}
    <Handle type="source" position={Position.Bottom} className="!bg-[#aeb6af]" />
  </div>;
}
const nodeTypes={agent:AgentNode};

export default function Dashboard(){
  const queryClient=useQueryClient();
  const {selectedAgentId,setSelectedAgentId,tab,setTab}=useUiStore();
  const [live,setLive]=useState('connecting');
  const [instruction,setInstruction]=useState('');
  const [title,setTitle]=useState('');
  const [assignee,setAssignee]=useState('kai');
  const [jobFilter,setJobFilter]=useState('all');
  const [poolPercent,setPoolPercent]=useState('30');
  const [revenueAmount,setRevenueAmount]=useState('');
  const [revenueLabel,setRevenueLabel]=useState('');
  const [newAgentName,setNewAgentName]=useState('');
  const [newAgentRole,setNewAgentRole]=useState('');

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
  const createJob=useMutation({mutationFn:()=>fetchJson('/api/jobs',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({title,instruction,assigneeId:assignee,priority:'normal',dueLabel:''})}),onSuccess:()=>{setTitle('');setInstruction('');invalidate();}});
  const patchJob=useMutation({mutationFn:({id,state}:{id:string;state:string})=>fetchJson(`/api/jobs/${id}`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({state})}),onSuccess:invalidate});
  const decide=useMutation({mutationFn:({id,state}:{id:string;state:string})=>fetchJson(`/api/approvals/${id}`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({state})}),onSuccess:invalidate});
  const saveSalary=useMutation({mutationFn:()=>fetchJson('/api/salary',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({poolPercent:Number(poolPercent),month:stateQ.data?.finance.month||'2026-12',revenueLabel,revenueAmount:revenueAmount?Number(revenueAmount):undefined})}),onSuccess:()=>{setRevenueAmount('');setRevenueLabel('');invalidate();}});
  const addAgent=useMutation({mutationFn:()=>fetchJson('/api/agents',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:newAgentName,role:newAgentRole,salaryTarget:3000})}),onSuccess:()=>{setNewAgentName('');setNewAgentRole('');invalidate();}});

  const data=stateQ.data;
  const selected=data?.agents.find(a=>a.id===selectedAgentId) ?? data?.agents.find(a=>a.id==='max');
  const waiting=data?.approvals.filter(a=>a.state==='waiting') ?? [];
  const filteredJobs=useMemo(()=> (data?.jobs??[]).filter(j=>jobFilter==='all'||j.state===jobFilter),[data?.jobs,jobFilter]);

  const nodes:Node[]=useMemo(()=> (data?.agents??[]).map(a=>({id:a.id,type:'agent',position:{x:a.x,y:a.y},data:{agent:a},selected:a.id===selectedAgentId,draggable:true})),[data,selectedAgentId]);
  const edges:Edge[]=useMemo(()=>{
    if(!data) return [];
    const base:Edge[]=[
      {id:'aman-max',source:'aman',target:'max',label:'decisions',markerEnd:{type:MarkerType.ArrowClosed},animated:true},
      {id:'max-kai',source:'max',target:'kai',label:'briefs + QA',markerEnd:{type:MarkerType.ArrowClosed},animated:true},
    ];
    data.agents.filter(a=>a.kind==='future').forEach(a=>base.push({id:`max-${a.id}`,source:'max',target:a.id,label:'future',style:{strokeDasharray:'5 5'}}));
    return base;
  },[data]);

  if(stateQ.isLoading) return <main className="grid min-h-screen place-items-center text-sm text-[#68736d]">Loading Agent Company…</main>;
  if(stateQ.error || !data) return <main className="mx-auto max-w-xl p-8"><h1 className="text-xl font-semibold">Database not ready</h1><p className="mt-2 text-sm text-[#68736d]">Run npm run db:setup, then refresh.</p></main>;

  const tabs=[['jobs','Jobs',BriefcaseBusiness],['threads','Threads',MessageSquareText],['approvals',`Approvals ${waiting.length?`(${waiting.length})`:''}`,ShieldCheck],['salary','Salary',CircleDollarSign],['todoist','Todoist',ListTodo],['outputs','Outputs',Inbox],['events','Events',Radio]] as const;

  return <main className="min-h-screen">
    <header className="border-b border-[#d9ddd8] bg-[#fbfbf8] px-4 py-4 md:px-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#68736d]">Aman · Boss</div>
          <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em]">Agent Company</h1>
          <p className="text-sm text-[#68736d]">Max in the centre. Kai connected. Future agents join through Max.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="rounded-full bg-[#e7efe8] px-3 py-1 text-[#41634a]"><Radio className="mr-1 inline h-3.5 w-3.5" />{live}</span>
          <span className="tabular rounded-full bg-white px-3 py-1 ring-1 ring-[#d9ddd8]">Dec revenue {rupees(data.finance.monthRevenue)}</span>
          <span className="tabular rounded-full bg-white px-3 py-1 ring-1 ring-[#d9ddd8]">Salary pool {rupees(data.finance.pool)}</span>
        </div>
      </div>
    </header>

    <section className="grid gap-0 lg:grid-cols-[minmax(0,1fr)_390px]">
      <div className="min-w-0 border-b border-[#d9ddd8] lg:border-b-0 lg:border-r">
        <div className="h-[460px] min-h-[420px] bg-[#f3f4ef] sm:h-[520px] md:h-[600px]">
          <ReactFlow nodes={nodes} edges={edges} nodeTypes={nodeTypes} fitView fitViewOptions={{padding:0.14}} minZoom={0.28} maxZoom={1.4} onNodeClick={(_,node)=>{setSelectedAgentId(node.id); if(node.id==='kai'||node.id==='max') setAssignee(node.id);}} proOptions={{hideAttribution:true}}>
            <Background color="#d9ddd8" gap={28} size={1} />
            <Controls showInteractive={false} />
          </ReactFlow>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#d9ddd8] bg-[#fbfbf8] px-4 py-3 text-sm md:px-6">
          <div className="text-[#68736d]"><span className="font-medium text-[#17202b]">External client:</span> Byron Walsh. Client work only, not team, not employee.</div>
          <div className="text-[#68736d]">Click any node to inspect. Drag nodes to arrange your company.</div>
        </div>

        <div className="bg-white px-4 py-5 md:px-6">
          <div className="no-scrollbar flex gap-1 overflow-x-auto border-b border-[#e3e6e0] pb-2">
            {tabs.map(([id,label,Icon])=><button key={id} onClick={()=>setTab(id)} className={`flex shrink-0 items-center gap-1.5 rounded-[6px] px-3 py-1.5 text-sm ${tab===id?'bg-[#17202b] text-white':'text-[#68736d] hover:bg-[#f0f1ec]'}`}><Icon className="h-4 w-4" />{label}</button>)}
          </div>
          <motion.div key={tab} initial={{opacity:0,y:4}} animate={{opacity:1,y:0}} transition={{duration:0.18}} className="pt-4">
            {tab==='jobs' && <div>
              <div className="no-scrollbar mb-3 flex gap-1.5 overflow-x-auto pb-1">
                {['all','instructed','accepted','working','qa','waiting_boss','done','blocked','parked'].map(s=><button key={s} onClick={()=>setJobFilter(s)} className={`shrink-0 rounded-[4px] border px-2.5 py-1 text-xs ${jobFilter===s?'border-[#17202b] bg-[#17202b] text-white':'border-[#d9ddd8] bg-white text-[#68736d] hover:bg-[#f0f1ec]'}`}>{pretty(s)}</button>)}
              </div>
              {filteredJobs.length===0 ? <div className="border-t border-[#eceee9] py-6 text-sm text-[#68736d]">No jobs in {pretty(jobFilter)}.</div> : <div className="divide-y divide-[#eceee9]">{filteredJobs.map(job=><div key={job.id} className="grid gap-2 py-3 md:grid-cols-[1fr_auto]"><div><div className="font-medium">{job.title}</div><div className="mt-1 text-sm text-[#68736d]">{job.instruction}</div><div className="mt-2 flex flex-wrap gap-2 text-xs"><span className={`rounded-[4px] px-2 py-0.5 ${statusTone(job.state)}`}>{pretty(job.state)}</span><span className="rounded-[4px] bg-[#eceee9] px-2 py-0.5 text-[#68736d]">{job.assignee.name}</span>{job.dueLabel&&<span className="rounded-[4px] bg-[#f6ead2] px-2 py-0.5 text-[#7c5410]">{job.dueLabel}</span>}</div></div><select value={job.state} onChange={e=>patchJob.mutate({id:job.id,state:e.target.value})} className="h-9 rounded-[6px] border border-[#d9ddd8] bg-white px-2 text-sm">{['instructed','accepted','working','qa','waiting_boss','done','blocked','parked'].map(s=><option key={s} value={s}>{pretty(s)}</option>)}</select></div>)}</div>}
            </div>}
            {tab==='threads' && (data.messages.length===0 ? <div className="py-6 text-sm text-[#68736d]">No messages recorded yet.</div> : <div className="space-y-3">{data.messages.map(m=><div key={m.id} className="grid grid-cols-[110px_1fr] gap-3 border-b border-[#eceee9] pb-3 text-sm"><div className="text-[#68736d]"><span className="font-medium text-[#17202b]">{m.fromName}</span> → {m.toName}<div className="text-xs">{m.kind}</div></div><div>{m.body}</div></div>)}</div>)}
            {tab==='approvals' && (data.approvals.length===0 ? <div className="py-6 text-sm text-[#68736d]">No approvals waiting.</div> : <div className="divide-y divide-[#eceee9]">{data.approvals.map(a=><div key={a.id} className="flex flex-wrap items-start justify-between gap-3 py-3"><div className="max-w-2xl"><div className="font-medium">{a.title}</div><div className="mt-1 text-sm text-[#68736d]">{a.detail}</div><span className={`mt-2 inline-block rounded-[4px] px-2 py-0.5 text-xs ${statusTone(a.state==='waiting'?'waiting':a.state)}`}>{a.state}</span></div>{a.state==='waiting'&&<div className="flex gap-2"><button onClick={()=>decide.mutate({id:a.id,state:'approved'})} className="rounded-[6px] bg-[#243b6b] px-3 py-2 text-sm text-white"><Check className="mr-1 inline h-4 w-4" />Approve</button><button onClick={()=>decide.mutate({id:a.id,state:'parked'})} className="rounded-[6px] border border-[#d9ddd8] px-3 py-2 text-sm"><Pause className="mr-1 inline h-4 w-4" />Park</button><button onClick={()=>decide.mutate({id:a.id,state:'rejected'})} className="rounded-[6px] border border-[#d9ddd8] px-3 py-2 text-sm"><X className="mr-1 inline h-4 w-4" />Reject</button></div>}</div>)}</div>)}
            {tab==='salary' && <div>
              <div className="grid gap-4 md:grid-cols-3">
                <div><div className="text-xs uppercase tracking-wide text-[#68736d]">Revenue {data.finance.month}</div><div className="tabular mt-1 text-3xl font-medium">{rupees(data.finance.monthRevenue)}</div></div>
                <div><div className="text-xs uppercase tracking-wide text-[#68736d]">Salary pool</div><div className="tabular mt-1 text-3xl font-medium">{rupees(data.finance.pool)}</div><div className="text-sm text-[#68736d]">{data.setting?.poolPercent}% of revenue</div></div>
                <div><div className="text-xs uppercase tracking-wide text-[#68736d]">Rule</div><div className="mt-1 text-sm leading-relaxed text-[#68736d]">No revenue, no salary pool. Bonus only at performance 85+.</div></div>
              </div>
              <div className="mt-5 divide-y divide-[#eceee9]">{data.finance.salaries.map(s=><div key={s.agentId} className="grid gap-2 py-3 md:grid-cols-[120px_1fr_260px] md:items-center"><div className="font-medium">{s.name}</div><div className="h-2 overflow-hidden rounded-full bg-[#eceee9]"><div className="h-full rounded-full bg-[#5f7d67]" style={{width:`${s.progress}%`}} /></div><div className="tabular text-right text-sm text-[#68736d]">{rupees(s.earned)} of {rupees(s.target)} · left {rupees(Math.max(0, s.target - s.earned))} · bonus {rupees(s.bonus)}</div></div>)}</div>
              <div className="mt-5 grid gap-2 md:grid-cols-[140px_1fr_160px_auto]">
                <input value={poolPercent} onChange={e=>setPoolPercent(e.target.value)} inputMode="decimal" className="rounded-[6px] border border-[#d9ddd8] px-3 py-2" aria-label="Pool percent" />
                <input value={revenueLabel} onChange={e=>setRevenueLabel(e.target.value)} placeholder="New revenue label" className="rounded-[6px] border border-[#d9ddd8] px-3 py-2" />
                <input value={revenueAmount} onChange={e=>setRevenueAmount(e.target.value)} placeholder="Amount ₹" inputMode="decimal" className="rounded-[6px] border border-[#d9ddd8] px-3 py-2" />
                <button onClick={()=>saveSalary.mutate()} className="rounded-[6px] bg-[#17202b] px-4 py-2 text-white">Save salary</button>
              </div>
              {data.revenue.length>0 && <div className="mt-5 border-t border-[#e3e6e0] pt-3">
                <div className="mb-2 text-xs uppercase tracking-wide text-[#68736d]">Revenue ledger</div>
                <div className="divide-y divide-[#eceee9] text-sm">{data.revenue.map(r=><div key={r.id} className="flex flex-wrap justify-between gap-2 py-2"><span>{r.label} <span className="text-xs text-[#68736d]">({r.month})</span></span><span className="tabular font-medium">{rupees(r.amount)}</span></div>)}</div>
              </div>}
            </div>}
            {tab==='todoist' && <div>{todoQ.data?.connected ? <div className="divide-y divide-[#eceee9]">{todoQ.data.tasks.map((t:any)=><div key={t.id} className="flex justify-between gap-3 py-2.5 text-sm"><span>{t.content}</span><span className="text-[#68736d]">{t.due||''}</span></div>)}</div> : <div className="rounded-[8px] border border-dashed border-[#c7ccc4] p-4 text-sm text-[#68736d]"><ListTodo className="mb-2 h-5 w-5" />{todoQ.data?.message||'Todoist not connected yet.'}<div className="mt-2">Add <code>TODOIST_API_TOKEN</code> to local <code>.env</code>, restart, and your tasks appear here beside agent work.</div></div>}</div>}
            {tab==='outputs' && (data.outputs.length===0 ? <div className="py-6 text-sm text-[#68736d]">No outputs recorded yet.</div> : <div className="divide-y divide-[#eceee9]">{data.outputs.map(o=><div key={o.id} className="py-3"><div className="font-medium">{o.title}</div><div className="mt-1 text-sm text-[#68736d]">{o.summary}</div><div className="mt-1 text-xs text-[#68736d]">{o.agent?.name||'Company'} · {o.kind}</div></div>)}</div>)}
            {tab==='events' && (data.events.length===0 ? <div className="py-6 text-sm text-[#68736d]">No events recorded yet.</div> : <div className="divide-y divide-[#eceee9]">{data.events.map(e=><div key={e.id} className="grid gap-1 py-2.5 text-sm md:grid-cols-[150px_1fr]"><div className="text-[#68736d]">{new Date(e.createdAt).toLocaleString('en-IN')}</div><div><span className="font-medium">{e.actor}</span> · {e.title}{e.detail&&<div className="text-[#68736d]">{e.detail}</div>}</div></div>)}</div>)}
          </motion.div>
        </div>
      </div>

      <aside className="bg-[#fbfbf8] px-4 py-5 md:px-6">
        {selected && <motion.div key={selected.id} initial={{opacity:0,x:8}} animate={{opacity:1,x:0}} transition={{duration:0.18}}>
          <div className="flex items-start justify-between gap-3">
            <div><div className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#68736d]">Inspector</div><h2 className="mt-1 text-2xl font-semibold">{selected.name}</h2><p className="text-sm text-[#68736d]">{selected.role}</p></div>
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
          {selected.salaryTarget>0 && <div className="rounded-xl bg-white p-4 ring-1 ring-[#d9ddd8]"><div className="flex items-center justify-between"><span className="text-sm text-[#68736d]">Salary target</span><span className="tabular font-semibold">{rupees(selected.salaryTarget)}</span></div><div className="mt-2 text-sm text-[#68736d]">Earned from revenue pool, not coins. Bonus needs performance 85+.</div></div>}
        </motion.div>}

        <section className="mt-7 border-t border-[#d9ddd8] pt-5">
          <h3 className="flex items-center gap-2 font-semibold"><Sparkles className="h-4 w-4" /> Instruct through Max</h3>
          <p className="mt-1 text-sm text-[#68736d]">You instruct here. Max routes, QA-checks, and brings decisions back.</p>
          <div className="mt-3 space-y-2">
            <select value={assignee} onChange={e=>setAssignee(e.target.value)} className="w-full rounded-lg border border-[#d9ddd8] bg-white px-3 py-2.5"><option value="kai">Kai · client-work manager</option><option value="max">Max · chief of staff</option></select>
            <input value={title} onChange={e=>setTitle(e.target.value)} placeholder="Job title" className="w-full rounded-lg border border-[#d9ddd8] bg-white px-3 py-2.5" />
            <textarea value={instruction} onChange={e=>setInstruction(e.target.value)} placeholder="Exact instruction, scope, deadline, what not to do" rows={5} className="w-full resize-none rounded-lg border border-[#d9ddd8] bg-white px-3 py-2.5" />
            <button disabled={!title.trim()||!instruction.trim()||createJob.isPending} onClick={()=>createJob.mutate()} className="w-full rounded-lg bg-[#243b6b] px-4 py-2.5 font-medium text-white disabled:opacity-40">{createJob.isPending?'Sending…':'Send instruction'}</button>
            {createJob.isSuccess&&<p className="text-sm text-[#41634a]">Instruction saved. Max Bridge event created.</p>}
          </div>
        </section>

        <section className="mt-7 border-t border-[#d9ddd8] pt-5">
          <h3 className="flex items-center gap-2 font-semibold"><UserRound className="h-4 w-4" /> Add future agent</h3>
          <div className="mt-3 space-y-2">
            <input value={newAgentName} onChange={e=>setNewAgentName(e.target.value)} placeholder="Agent name" className="w-full rounded-lg border border-[#d9ddd8] bg-white px-3 py-2.5" />
            <input value={newAgentRole} onChange={e=>setNewAgentRole(e.target.value)} placeholder="Role, example Sales Manager" className="w-full rounded-lg border border-[#d9ddd8] bg-white px-3 py-2.5" />
            <button disabled={!newAgentName.trim()||!newAgentRole.trim()||addAgent.isPending} onClick={()=>addAgent.mutate()} className="w-full rounded-lg border border-[#17202b] px-4 py-2.5 font-medium disabled:opacity-40"><Plus className="mr-1 inline h-4 w-4" />Add slot under Max</button>
          </div>
        </section>

        <section className="mt-7 border-t border-[#d9ddd8] pt-5 text-sm leading-relaxed text-[#68736d]">
          <h3 className="flex items-center gap-2 font-semibold text-[#17202b]"><Clock3 className="h-4 w-4" /> Standing rules</h3>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>Aman final yes. Max QA. Kai never contacts clients.</li>
            <li>AI does not script. Aman scripts and finalizes.</li>
            <li>No publish, delete, spending or vidIQ without explicit instruction.</li>
            <li>Salary unlocks only when business revenue is recorded.</li>
          </ul>
        </section>
      </aside>
    </section>
  </main>;
}
