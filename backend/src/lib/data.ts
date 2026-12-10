import { cacheLife, cacheTag } from "next/cache";
import { prisma } from "./prisma";

export async function getServices() {
    "use cache";
    cacheTag("services");
    cacheLife("hours");
    return prisma.service.findMany({
        orderBy: { order: "asc" },
    })
}
export async function getProjects() {
    "use cache";
    cacheTag("projects");
    cacheLife("hours");
    return prisma.project.findMany({
        orderBy: { order: "asc" },
    })
}
export async function getExperiences() {
    "use cache";
    cacheTag("experiences");
    cacheLife("hours");
    return prisma.experience.findMany({
        orderBy: { order: "asc" },
    })
}
export async function getTestimonials() {
    "use cache";
    cacheTag("testimonials");
    cacheLife("hours");
    return prisma.testimonial.findMany({
        orderBy: { order: "asc" },
    })
}   