import { z } from 'zod';
export const jobCreateSchema = z.object({ title: z.string().min(3).max(140), instruction: z.string().min(5).max(4000), assigneeId: z.string().min(1), priority: z.enum(['low','normal','high']).default('normal'), dueLabel: z.string().max(80).default('') });
export const jobPatchSchema = z.object({ state: z.enum(['instructed','accepted','working','qa','waiting_boss','done','blocked','parked']) });
export const agentCreateSchema = z.object({ name: z.string().min(2).max(60), role: z.string().min(3).max(100), salaryTarget: z.number().min(0).max(1000000).default(3000) });
export const salaryPatchSchema = z.object({ poolPercent: z.number().min(0).max(80), month: z.string().regex(/^\d{4}-\d{2}$/), revenueLabel: z.string().max(140).optional(), revenueAmount: z.number().min(0).optional() });
export const approvalPatchSchema = z.object({ state: z.enum(['approved','parked','rejected']) });
