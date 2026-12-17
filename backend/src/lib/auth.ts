import { createHash } from "crypto";
import { cookies } from "next/headers";
import { prisma } from "./prisma";

export async function getCurrentUser() {
    const cookieStore = await cookies();
    const token = cookieStore.get("session")?.value;

    if (!token) return null;

    const sessionId = createHash("sha256")
        .update(token)
        .digest("hex");

    const session = await prisma.session.findUnique({
        where: { id: sessionId },
        include: { user: true },
    });

    if (!session || session.expiresAt < new Date()) {
        return null;
    }

    return session.user;
}