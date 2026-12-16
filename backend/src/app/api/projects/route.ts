import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getProjects } from "@/lib/data";
import { prisma } from "@/lib/prisma";
import { revalidateTag } from "next/cache";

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

        const body = await req.json();

        // Validate required fields
        const required = ["title", "category", "description", "tech", "icon"];
        for (const field of required) {
            if (!body[field]) {
                return NextResponse.json(
                    { error: `Missing required field: ${field}` },
                    { status: 400 }
                );
            }
        }
        if (!Array.isArray(body.tech)) {
            return NextResponse.json(
                { error: "tech must be an array" },
                { status: 400 }
            );
        }

        const lastProject = await prisma.project.findFirst({
            orderBy: { order: "desc" },
            select: { order: true },
        });

        const project = await prisma.project.create({
            data: {
                title: body.title,
                category: body.category,
                description: body.description,
                tech: body.tech,
                icon: body.icon,
                androidUrl: body.androidUrl ?? null,
                iosUrl: body.iosUrl ?? null,
                featured: body.featured ?? true,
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

        const body = await req.json();

        if (!body.id) {
            return NextResponse.json(
                { error: "Project id is required" },
                { status: 400 }
            );
        }

        const project = await prisma.project.update({
            where: { id: body.id },
            data: {
                title: body.title,
                category: body.category,
                description: body.description,
                tech: body.tech,
                icon: body.icon,
                androidUrl: body.androidUrl ?? null,
                iosUrl: body.iosUrl ?? null,
                featured: body.featured ?? true,
                ...(body.order !== undefined && { order: body.order }),
            },
        });
        revalidateTag("projects", { expire: 0 });

        return NextResponse.json(project);
    } catch (error) {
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

        const { searchParams } = new URL(req.url);
        const id = searchParams.get("id");

        if (!id) {
            return NextResponse.json(
                { error: "Project id is required" },
                { status: 400 }
            );
        }

        await prisma.project.delete({
            where: { id: parseInt(id) },
        });
        revalidateTag("projects", { expire: 0 });

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("Error deleting project:", error);
        return NextResponse.json(
            { error: "Failed to delete project" },
            { status: 500 }
        );
    }
}
