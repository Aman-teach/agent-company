import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';

const positionSchema = z.object({ x: z.number().finite(), y: z.number().finite() });

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const parsed = positionSchema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: 'Position must include numeric x and y' }, { status: 400 });
  const agent = await prisma.agent.update({ where: { id }, data: parsed.data });
  return NextResponse.json({ agent });
}
