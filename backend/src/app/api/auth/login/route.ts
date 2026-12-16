import { createHash, randomBytes } from "crypto";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { clearFailures, recordFailure, retryAfterSeconds } from "@/lib/rate_limit";

export async function POST(req: NextRequest) {
    try {
        const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";

        const wait = retryAfterSeconds(ip);
        if (wait > 0) {
            return NextResponse.json(
                { error: "Too many login attempts. Try again later." },
                { status: 429, headers: { "Retry-After": String(wait) } },
            );
        }
        const { email, password } = await req.json();

        const user = await prisma.user.findUnique({
            where: { email: email.toLowerCase() },
        });

        const validPassword = user
            && await bcrypt.compare(password, user.passwordHash);

        if (!validPassword) {
            recordFailure(ip);
            return NextResponse.json(
                { message: "Invalid email or password" },
                { status: 401 },
            );
        }

        clearFailures(ip);

        const token = randomBytes(32).toString("hex");
        const sessionId = createHash("sha256")
            .update(token)
            .digest("hex");

        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + 7);

        await prisma.session.create({
            data: { id: sessionId, userId: user.id, expiresAt },
        });

        const cookieStore = await cookies();
        cookieStore.set("session", token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            maxAge: 60 * 60 * 24 * 7,
            path: "/",
        });

        return NextResponse.json({
            message: "Login successful",
            user: { id: user.id, email: user.email },
        });
    } catch (error) {
        console.error("Login error:", error);
        return NextResponse.json(
            { error: "Failed to log in" },
            { status: 500 },
        );
    }
}
