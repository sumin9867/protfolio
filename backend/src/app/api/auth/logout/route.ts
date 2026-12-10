import { createHash } from "crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST() {
    const cookieStore = await cookies();
    const token = cookieStore.get("session")?.value;

    if (token) {
        const sessionId = createHash("sha256")
            .update(token)
            .digest("hex");

        await prisma.session.deleteMany({ where: { id: sessionId } });
        cookieStore.delete("session");
    }

    return NextResponse.json({ message: "Logout successful" });
}
