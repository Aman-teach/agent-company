import { describe, expect, it } from 'vitest';
import { attachmentCreateSchema, approvalCreateSchema } from '../lib/validation';
describe('attachments',()=>{
  it('allows web, public and sandbox attachments',()=>{
    expect(attachmentCreateSchema.safeParse({approvalId:'a1',title:'Report',url:'https://example.com/report.pdf',type:'pdf'}).success).toBe(true);
    expect(attachmentCreateSchema.safeParse({approvalId:'a1',title:'Report',url:'/reports/kai.html',type:'website'}).success).toBe(true);
    expect(attachmentCreateSchema.safeParse({jobId:'j1',title:'Space',url:'sandbox://workspace/report.md',type:'space'}).success).toBe(true);
  });
  it('rejects mailto and missing target',()=>{
    expect(attachmentCreateSchema.safeParse({approvalId:'a1',title:'Mail',url:'mailto:test@example.com',type:'link'}).success).toBe(false);
    expect(attachmentCreateSchema.safeParse({title:'No target',url:'https://example.com',type:'link'}).success).toBe(false);
  });
  it('allows approval with multiple attachments',()=>{
    expect(approvalCreateSchema.safeParse({title:'Approve report',detail:'Check attached output',attachments:[{title:'PDF',url:'https://example.com/a.pdf',type:'pdf'},{title:'Site',url:'https://example.com',type:'website'}]}).success).toBe(true);
  });
});
