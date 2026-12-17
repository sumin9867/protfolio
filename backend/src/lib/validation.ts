import { NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "../../generated/prisma/client";

// A database id: "5" or 5 becomes 5; "abc", -2, 0 and a missing id are rejected.
export const idSchema = z.coerce.number().int().positive();

// 400 response listing which fields were wrong, e.g.
// { error: "Invalid project", details: { title: ["title is required"] } }
export function validationError(name: string, error: z.ZodError) {
    return NextResponse.json(
        { error: `Invalid ${name}`, details: z.flattenError(error).fieldErrors },
        { status: 400 },
    );
}

// True when Prisma couldn't find the row to update/delete (error code P2025)
export function isNotFound(error: unknown) {
    return (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2025"
    );
}