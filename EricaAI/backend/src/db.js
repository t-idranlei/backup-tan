import { PrismaClient } from "@prisma/client";

// Isang PrismaClient lang para sa buong app (shared connection pool)
const prisma = new PrismaClient();

export default prisma;
