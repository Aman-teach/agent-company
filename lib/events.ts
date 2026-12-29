import { prisma } from './prisma';
export async function logEvent(type: string, actor: string, title: string, detail = '', entityId = '') {
  return prisma.event.create({ data: { type, actor, title, detail, entityId } });
}
