import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export const models = {
  Category: prisma.category,
  Post: prisma.post,
  Comment: prisma.comment,
  Tag: prisma.tag,
};