import { z } from 'zod';
export const attachmentTypeSchema = z.enum(['website','form','pdf','space','image','doc','sheet','file','link']);
export const attachmentUrlSchema = z.string().trim().min(1).max(2000).refine((value)=>{
  if(value.startsWith('/') && !value.startsWith('//')) return true;
  if(value.startsWith('sandbox://workspace/')) return true;
  try{ const url=new URL(value); return url.protocol==='http:' || url.protocol==='https:'; }catch{ return false; }
},{message:'Attachment must be an http/https link, public app path, or sandbox workspace path'});
export const attachmentSchema = z.object({ title:z.string().trim().min(1).max(180), url:attachmentUrlSchema, type:attachmentTypeSchema.default('link'), createdBy:z.string().trim().min(1).max(60).default('Max') });
export const jobCreateSchema = z.object({ title: z.string().min(3).max(140), instruction: z.string().min(5).max(4000), assigneeId: z.string().min(1), priority: z.enum(['low','normal','high']).default('normal'), dueLabel: z.string().max(80).default(''), attachment: attachmentSchema.optional() });
export const jobPatchSchema = z.object({ state: z.enum(['instructed','accepted','working','qa','waiting_boss','done','blocked','parked']) });
export const agentCreateSchema = z.object({ name: z.string().min(2).max(60), role: z.string().min(3).max(100), salaryTarget: z.number().min(0).max(1000000).default(3000) });
export const salaryPatchSchema = z.object({ poolPercent: z.number().min(0).max(80), month: z.string().regex(/^\d{4}-\d{2}$/), revenueLabel: z.string().max(140).optional(), revenueAmount: z.number().min(0).optional() });
export const approvalPatchSchema = z.object({ state: z.enum(['approved','parked','rejected']).optional(), attachment: attachmentSchema.optional() }).refine(data=>data.state||data.attachment,{message:'Provide a decision or attachment'});
export const approvalCreateSchema = z.object({ title:z.string().trim().min(3).max(180), detail:z.string().trim().min(1).max(4000), jobId:z.string().optional(), attachments:z.array(attachmentSchema).max(12).default([]) });
export const attachmentCreateSchema = attachmentSchema.extend({ approvalId:z.string().optional(), jobId:z.string().optional(), outputId:z.string().optional(), messageId:z.string().optional() }).refine(data=>data.approvalId||data.jobId||data.outputId||data.messageId,{message:'Attach to an approval, job, output, or message'});
export const outputCreateSchema = z.object({ title:z.string().trim().min(3).max(180), summary:z.string().trim().min(1).max(4000), kind:z.string().trim().min(1).max(60).default('report'), agentId:z.string().optional(), jobId:z.string().optional(), attachment:attachmentSchema.optional(), approvalTitle:z.string().trim().max(180).optional() });
