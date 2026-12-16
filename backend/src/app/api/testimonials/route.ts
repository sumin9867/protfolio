import { revalidateTag } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { getTestimonials } from "@/lib/data";
import { prisma } from "@/lib/prisma";
import { idSchema, isNotFound, validationError } from "@/lib/validation";

const testimonialFields = {
    quote: z.string().trim().min(1, "quote is required"),
    author: z.string().trim().min(1, "author is required"),
    role: z.string().trim().min(1, "role is required"),
    avatar: z.string().trim().min(1).nullable().optional(),
};

const createTestimonialSchema = z.object(testimonialFields);

const updateTestimonialSchema = z.object({
    id: idSchema,
    ...testimonialFields,
    order: z.coerce.number().int().nonnegative().optional(),
});

export async function GET() {
    try {
        const testimonials = await getTestimonials();
        return NextResponse.json(testimonials);
    } catch (error) {
        console.error("Error fetching testimonials:", error);
        return NextResponse.json(
            { error: "Failed to fetch testimonials" },
            { status: 500 },
        );
    }
}

export async function POST(req: NextRequest) {
    try {
        if (!await getCurrentUser()) {
            return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
        }

        const parsed = createTestimonialSchema.safeParse(await req.json());
        if (!parsed.success) return validationError("testimonial", parsed.error);

        const lastTestimonial = await prisma.testimonial.findFirst({
            orderBy: { order: "desc" },
            select: { order: true },
        });

        const testimonial = await prisma.testimonial.create({
            data: {
                ...parsed.data,
                avatar: parsed.data.avatar ?? null,
                order: (lastTestimonial?.order ?? -1) + 1,
            },
        });

        revalidateTag("testimonials", { expire: 0 });
        return NextResponse.json(testimonial, { status: 201 });
    } catch (error) {
        console.error("Error creating testimonial:", error);
        return NextResponse.json(
            { error: "Failed to create testimonial" },
            { status: 500 },
        );
    }
}

export async function PUT(req: NextRequest) {
    try {
        if (!await getCurrentUser()) {
            return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
        }

        const parsed = updateTestimonialSchema.safeParse(await req.json());
        if (!parsed.success) return validationError("testimonial", parsed.error);

        const { id, order, ...fields } = parsed.data;
        const testimonial = await prisma.testimonial.update({
            where: { id },
            data: {
                ...fields,
                avatar: fields.avatar ?? null,
                ...(order !== undefined && { order }),
            },
        });

        revalidateTag("testimonials", { expire: 0 });
        return NextResponse.json(testimonial);
    } catch (error) {
        if (isNotFound(error)) {
            return NextResponse.json({ error: "Testimonial not found" }, { status: 404 });
        }
        console.error("Error updating testimonial:", error);
        return NextResponse.json(
            { error: "Failed to update testimonial" },
            { status: 500 },
        );
    }
}

export async function DELETE(req: NextRequest) {
    try {
        if (!await getCurrentUser()) {
            return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
        }

        const id = idSchema.safeParse(new URL(req.url).searchParams.get("id"));
        if (!id.success) return validationError("testimonial id", id.error);

        await prisma.testimonial.delete({ where: { id: id.data } });
        revalidateTag("testimonials", { expire: 0 });

        return NextResponse.json({ success: true });
    } catch (error) {
        if (isNotFound(error)) {
            return NextResponse.json({ error: "Testimonial not found" }, { status: 404 });
        }
        console.error("Error deleting testimonial:", error);
        return NextResponse.json(
            { error: "Failed to delete testimonial" },
            { status: 500 },
        );
    }
}
