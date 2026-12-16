import { revalidateTag } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { getServices } from "@/lib/data";
import { prisma } from "@/lib/prisma";
import { idSchema, isNotFound, validationError } from "@/lib/validation";

const serviceFields = {
    title: z.string().trim().min(1, "title is required"),
    items: z.array(z.string().trim().min(1)).min(1, "add at least one item"),
};

const createServiceSchema = z.object(serviceFields);

const updateServiceSchema = z.object({
    id: idSchema,
    ...serviceFields,
    order: z.coerce.number().int().nonnegative().optional(),
});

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

        const parsed = createServiceSchema.safeParse(await req.json());
        if (!parsed.success) return validationError("service", parsed.error);

        // Highest order so far, so the new service goes at the end
        const lastService = await prisma.service.findFirst({
            orderBy: { order: "desc" },
            select: { order: true },
        });

        const service = await prisma.service.create({
            data: {
                ...parsed.data,
                order: (lastService?.order ?? -1) + 1,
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

        const parsed = updateServiceSchema.safeParse(await req.json());
        if (!parsed.success) return validationError("service", parsed.error);

        const { id, ...fields } = parsed.data;

        const service = await prisma.service.update({
            where: { id },
            data: fields,
        });

        revalidateTag("services", { expire: 0 });
        return NextResponse.json(service);
    } catch (error) {
        if (isNotFound(error)) {
            return NextResponse.json({ error: "Service not found" }, { status: 404 });
        }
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

        // Same as the other routes: DELETE /api/services?id=5
        const id = idSchema.safeParse(new URL(req.url).searchParams.get("id"));
        if (!id.success) return validationError("service id", id.error);

        await prisma.service.delete({ where: { id: id.data } });

        revalidateTag("services", { expire: 0 });
        return NextResponse.json({ success: true });
    } catch (error) {
        if (isNotFound(error)) {
            return NextResponse.json({ error: "Service not found" }, { status: 404 });
        }
        console.error("Error deleting service:", error);
        return NextResponse.json(
            { error: "Failed to delete service" },
            { status: 500 }
        );
    }
}
