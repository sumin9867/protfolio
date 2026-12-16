import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getServices } from "@/lib/data";
import { prisma } from "@/lib/prisma";
import { revalidateTag } from "next/cache";


export async function GET() {
    try {
        const services = await getServices();
        return NextResponse.json(services);
    } catch (error) {
        console.error("Error fetching services:", error);
        return NextResponse.json(
            { error: "Failed to fetch services" },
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

        // Validate: title (string) and items (array) are required
        if (!body.title || !Array.isArray(body.items)) {
            return NextResponse.json(
                { error: "Title (string) and items (array) are required" },
                { status: 400 }
            );
        }

        // Get highest order to append at end
        const lastService = await prisma.service.findFirst({
            orderBy: { order: "desc" },
            select: { order: true },
        });

        const service = await prisma.service.create({
            data: {
                title: body.title,
                items: body.items,           // ← Array of strings
                order: (lastService?.order ?? -1) + 1,  // ← Auto-calculate order
            },
        });
        revalidateTag("services", { expire: 0 });

        return NextResponse.json(service, { status: 201 });
    } catch (error) {
        console.error("Error creating service:", error);
        return NextResponse.json(
            { error: "Failed to create service" },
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


        if (!body.id || !body.title || !Array.isArray(body.items)) {
            return NextResponse.json(
                { error: "ID, title (string) and items (array) are required" },
                { status: 400 }
            );
        }

        const service = await prisma.service.update({
            where: { id: body.id },
            data: {
                title: body.title,
                items: body.items,
            },
        });
        revalidateTag("services", { expire: 0 });

        return NextResponse.json(service, { status: 200 });
    }
    catch (error) {
        console.error("Error updating service:", error);
        return NextResponse.json(
            { error: "Failed to update service" },
            { status: 500 }
        );
    }
}
export async function DELETE(req: NextRequest) {
    try {
        if (!await getCurrentUser()) {
            return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
        }

        const body = await req.json();

        if (!body.id) {
            return NextResponse.json(
                { error: "ID is required" },
                { status: 400 }
            );
        }

        await prisma.service.delete({
            where: { id: body.id },
        });
        revalidateTag("services", { expire: 0 });

        return NextResponse.json({ message: "Service deleted successfully" }, { status: 200 });
    } catch (error) {
        console.error("Error deleting service:", error);
        return NextResponse.json(
            { error: "Failed to delete service" },
            { status: 500 }
        );
    }
}
