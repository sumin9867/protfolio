import { revalidateTag } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { getProjects } from "@/lib/data";
import { prisma } from "@/lib/prisma";
import { idSchema, isNotFound, validationError } from "@/lib/validation";

const projectFields = {
    title: z.string().trim().min(1, "title is required"),
    category: z.string().trim().min(1, "category is required"),
    description: z.string().trim().min(1, "description is required"),
    icon: z.string().trim().min(1, "icon is required"),
    tech: z.array(z.string().trim().min(1)).min(1, "add at least one tech"),
    androidUrl: z.url().nullable().optional(),
    iosUrl: z.url().nullable().optional(),
    featured: z.boolean().optional(),
};

const createProjectSchema = z.object(projectFields);

const updateProjectSchema = z.object({
    id: idSchema,
    ...projectFields,
    order: z.coerce.number().int().nonnegative().optional(),
});

export async function GET() {
    try {
        const projects = await getProjects();
        return NextResponse.json(projects);
    } catch (error) {
        console.error("Error fetching projects:", error);
        return NextResponse.json(
            { error: "Failed to fetch projects" },
            { status: 500 }
        );
    }
}

export async function POST(req: NextRequest) {
    try {
        if (!await getCurrentUser()) {
            return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
        }

        const parsed = createProjectSchema.safeParse(await req.json());
        if (!parsed.success) return validationError("project", parsed.error);

        const lastProject = await prisma.project.findFirst({
            orderBy: { order: "desc" },
            select: { order: true },
        });

        const project = await prisma.project.create({
            data: {
                ...parsed.data,
                androidUrl: parsed.data.androidUrl ?? null,
                iosUrl: parsed.data.iosUrl ?? null,
                featured: parsed.data.featured ?? true,
                order: (lastProject?.order ?? -1) + 1,
            },
        });

        revalidateTag("projects", { expire: 0 });
        return NextResponse.json(project, { status: 201 });
    } catch (error) {
        console.error("Error creating project:", error);
        return NextResponse.json(
            { error: "Failed to create project" },
            { status: 500 }
        );
    }
}

export async function PUT(req: NextRequest) {
    try {
        if (!await getCurrentUser()) {
            return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
        }

        const parsed = updateProjectSchema.safeParse(await req.json());
        if (!parsed.success) return validationError("project", parsed.error);

        const { id, ...fields } = parsed.data;

        const project = await prisma.project.update({
            where: { id },
            data: {
                ...fields,
                featured: fields.featured ?? true,
            },
        });

        revalidateTag("projects", { expire: 0 });
        return NextResponse.json(project);
    } catch (error) {
        if (isNotFound(error)) {
            return NextResponse.json({ error: "Project not found" }, { status: 404 });
        }
        console.error("Error updating project:", error);
        return NextResponse.json(
            { error: "Failed to update project" },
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
        if (!id.success) return validationError("project id", id.error);

        await prisma.project.delete({ where: { id: id.data } });

        revalidateTag("projects", { expire: 0 });
        return NextResponse.json({ success: true });
    } catch (error) {
        if (isNotFound(error)) {
            return NextResponse.json({ error: "Project not found" }, { status: 404 });
        }
        console.error("Error deleting project:", error);
        return NextResponse.json(
            { error: "Failed to delete project" },
            { status: 500 }
        );
    }
}
