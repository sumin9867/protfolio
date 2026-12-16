import { revalidateTag } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { getExperiences } from "@/lib/data";
import { prisma } from "@/lib/prisma";
import { idSchema, isNotFound, validationError } from "@/lib/validation";

const experienceFields = {
    role: z.string().trim().min(1, "role is required"),
    company: z.string().trim().min(1, "company is required"),
    period: z.string().trim().min(1, "period is required"), // shown as typed, e.g. "Feb 2025 – Present"
    points: z.array(z.string().trim().min(1)).min(1, "add at least one point"),
};

const createExperienceSchema = z.object(experienceFields);

const updateExperienceSchema = z.object({
    id: idSchema,
    ...experienceFields,
    order: z.coerce.number().int().nonnegative().optional(),
});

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
        if (!await getCurrentUser()) {
            return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
        }

        const parsed = createExperienceSchema.safeParse(await req.json());
        if (!parsed.success) return validationError("experience", parsed.error);

        const lastExp = await prisma.experience.findFirst({
            orderBy: { order: "desc" },
            select: { order: true },
        });

        const experience = await prisma.experience.create({
            data: {
                ...parsed.data,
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
        if (!await getCurrentUser()) {
            return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
        }

        const parsed = updateExperienceSchema.safeParse(await req.json());
        if (!parsed.success) return validationError("experience", parsed.error);

        const { id, ...fields } = parsed.data;

        const experience = await prisma.experience.update({
            where: { id },
            data: fields,
        });

        revalidateTag("experiences", { expire: 0 });
        return NextResponse.json(experience);
    } catch (error) {
        if (isNotFound(error)) {
            return NextResponse.json({ error: "Experience not found" }, { status: 404 });
        }
        console.error("Error updating experience:", error);
        return NextResponse.json(
            { error: "Failed to update experience" },
            { status: 500 }
        );
    }
}

export async function DELETE(req: NextRequest) {
    try {
        if (!await getCurrentUser()) {
            return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
        }

        const id = idSchema.safeParse(new URL(req.url).searchParams.get("id"));
        if (!id.success) return validationError("experience id", id.error);

        await prisma.experience.delete({ where: { id: id.data } });

        revalidateTag("experiences", { expire: 0 });
        return NextResponse.json({ success: true });
    } catch (error) {
        if (isNotFound(error)) {
            return NextResponse.json({ error: "Experience not found" }, { status: 404 });
        }
        console.error("Error deleting experience:", error);
        return NextResponse.json(
            { error: "Failed to delete experience" },
            { status: 500 }
        );
    }
}
