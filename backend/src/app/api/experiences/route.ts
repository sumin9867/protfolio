import { NextRequest, NextResponse } from "next/server";
import { getExperiences } from "@/lib/data";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { revalidateTag } from "next/cache";

export async function GET() {
    try {
        const experiences = await getExperiences();
        return NextResponse.json(experiences);
    } catch (error) {
        console.error("Error fetching experiences:", error);
        return NextResponse.json(
            { error: "Failed to fetch experiences" },
            { status: 500 }
        );
    }
}

export async function POST(req: NextRequest) {
    try {
        const user = await getCurrentUser();

        if (!user) {
            return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
        }
        const body = await req.json();

        const required = ["role", "company", "period", "points"];
        for (const field of required) {
            if (!body[field]) {
                return NextResponse.json(
                    { error: `Missing required field: ${field}` },
                    { status: 400 }
                );
            }
        }
        if (!Array.isArray(body.points)) {
            return NextResponse.json(
                { error: "points must be an array" },
                { status: 400 }
            );
        }

        const lastExp = await prisma.experience.findFirst({
            orderBy: { order: "desc" },
            select: { order: true },
        });

        const experience = await prisma.experience.create({
            data: {
                role: body.role,
                company: body.company,
                period: body.period,
                points: body.points,
                order: (lastExp?.order ?? -1) + 1,
            },
        });
        revalidateTag("experiences", { expire: 0 });

        return NextResponse.json(experience, { status: 201 });
    } catch (error) {
        console.error("Error creating experience:", error);
        return NextResponse.json(
            { error: "Failed to create experience" },
            { status: 500 }
        );
    }
}

export async function PUT(req: NextRequest) {
    try {
        const user = await getCurrentUser();

        if (!user) {
            return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
        }
        const body = await req.json();

        if (!body.id) {
            return NextResponse.json(
                { error: "Experience id is required" },
                { status: 400 }
            );
        }

        const experience = await prisma.experience.update({
            where: { id: body.id },
            data: {
                role: body.role,
                company: body.company,
                period: body.period,
                points: body.points,
                ...(body.order !== undefined && { order: body.order }),
            },
        });
        revalidateTag("experiences", { expire: 0 });

        return NextResponse.json(experience);
    } catch (error) {
        console.error("Error updating experience:", error);
        return NextResponse.json(
            { error: "Failed to update experience" },
            { status: 500 }
        );
    }
}

export async function DELETE(req: NextRequest) {
    try {
        const user = await getCurrentUser();

        if (!user) {
            return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
        }
        const { searchParams } = new URL(req.url);
        const id = searchParams.get("id");

        if (!id) {
            return NextResponse.json(
                { error: "Experience id is required" },
                { status: 400 }
            );
        }

        await prisma.experience.delete({
            where: { id: parseInt(id) },
        });
        revalidateTag("experiences", { expire: 0 });

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("Error deleting experience:", error);
        return NextResponse.json(
            { error: "Failed to delete experience" },
            { status: 500 }
        );
    }
}