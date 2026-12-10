import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

const services = [
  { title: "Mobile Development", items: ["Flutter", "Dart", "Android & iOS Development", "Responsive UI/UX", "Custom Animations"] },
  { title: "State Management", items: ["Bloc", "Cubit", "Provider"] },
  { title: "Backend & APIs", items: ["Firebase", "Supabase (Learning)", "REST APIs", "GraphQL"] },
  { title: "Maps & Real-Time", items: ["Google Maps SDK", "OpenStreetMap", "Nominatim", "Geolocation", "Real-Time Tracking"] },
  { title: "Architecture & Tools", items: ["Clean Architecture", "Git & GitHub", "CI/CD", "Android Studio", "VS Code", "Xcode", "Figma", "Postman"] },
  { title: "Deployment", items: ["Google Play Store", "Apple App Store"] },
  { title: "Real-Time Communication", items: ["WebSocket", "WebRTC (Audio & Video Calling)", "Socket.IO", "System Design"] },
];

const projects = [
  {
    title: "Tithi Ghadi",
    category: "Panchang Calendar",
    description: "Nepali Panchang calendar app with astronomical timekeeping and daily Tithi details.",
    tech: ["Flutter", "REST API", "Animations"],
    icon: "/apps/tithi-ghadi.png",
    androidUrl: "https://play.google.com/store/apps/details?id=com.kataho.tithighadi&hl=en",
    iosUrl: "https://apps.apple.com/in/app/tithi-ghadi/id6768195077",
  },
  {
    title: "Connect KMC",
    category: "Municipality App",
    description: "Official Kathmandu Metropolitan City app connecting citizens with municipal services.",
    tech: ["Flutter", "REST API", "Google Maps"],
    icon: "/apps/connect-kmc.png",
    androidUrl: "https://play.google.com/store/apps/details?id=np.gov.connect.kathmandu",
    iosUrl: "https://apps.apple.com/np/app/connect-kmc/id6767496815",
  },
  {
    title: "KataHo",
    category: "Digital Address",
    description: "Digital addressing app with real-time location and Google Maps integration.",
    tech: ["Flutter", "Google Maps SDK", "REST API"],
    icon: "/apps/kataho.png",
    androidUrl: "https://play.google.com/store/apps/details?id=com.ramlaxman.kataHo&hl=en",
    iosUrl: "https://apps.apple.com/np/app/kataho-%E0%A4%95%E0%A4%A4-%E0%A4%B9/id1671536921",
  },
  {
    title: "TrackOn GPS",
    category: "Real-Time Tracking",
    description: "Real-time GPS tracking with Web Sockets and live Google Maps location updates.",
    tech: ["Flutter", "Web Sockets", "Google Maps"],
    icon: "/apps/trackon.png",
    androidUrl: "https://play.google.com/store/apps/details?id=com.itsoch.trackon&hl=en",
    iosUrl: "https://apps.apple.com/np/app/trackon-gps/id1573197793",
  },
  {
    title: "VithiTrack",
    category: "GPS Tracking",
    description: "Vehicle GPS tracking app with responsive layouts and live map telemetry.",
    tech: ["Flutter", "Google Maps SDK", "REST API"],
    icon: "/apps/vithitrack.png",
    androidUrl: "https://play.google.com/store/apps/details?id=com.acube.gps",
    iosUrl: "https://apps.apple.com/in/app/vithitrack/id6759089369",
  },
  {
    title: "GPS Nepal",
    category: "GPS Tracking",
    description: "GPS tracking solution for vehicles and assets across Nepal with live maps.",
    tech: ["Flutter", "Google Maps", "REST API"],
    icon: "/apps/gps-nepal.png",
    androidUrl: "https://play.google.com/store/apps/details?id=com.shiva.gpstracker&hl=en",
    iosUrl: "https://apps.apple.com/us/app/gps-nepal/id1281231338",
  },
  {
    title: "Swift HRMS",
    category: "HR Management",
    description: "Human Resource Management System with employee, attendance, and payroll modules built on Bloc/Cubit.",
    tech: ["Flutter", "Bloc/Cubit", "GraphQL"],
    icon: "/apps/swift-hrms.png",
    androidUrl: "https://play.google.com/store/apps/details?id=com.featherwebs.control&hl=en",
    iosUrl: null,
  },
];

const experiences = [
  {
    role: "Mid-Flutter Developer",
    company: "Technology Sales Pvt. Ltd.",
    period: "Feb 2025 – Present",
    points: [
      "Built digital address, Panchang calendar, and emergency response apps (KataHo, Tithi, ERC) with real-time tracking, REST API integration, and Google Maps SDK.",
      "Developed custom UI components with responsive layouts across multiple screen sizes.",
    ],
  },
  {
    role: "Jr. Flutter Developer",
    company: "Trackon GPS",
    period: "Feb 2025 – Jan 2026",
    points: [
      "Worked on Web Socket and Google Maps SDK integrations for real-time tracking features.",
      "Developed custom UI components and responsive layouts; integrated REST APIs for efficient data flow.",
    ],
  },
  {
    role: "Flutter Trainee",
    company: "Featherwebs",
    period: "Aug 2024 – Feb 2025",
    points: [
      "Engineered Swift HRMS and contributed to the Kirtipur Municipality application using Flutter.",
      "Built employee management, attendance, and payroll modules with Bloc/Cubit; integrated REST & GraphQL APIs.",
    ],
  },
];

const testimonials = [
  {
    quote: "Sumin delivered clean, well-architected Flutter code and was a reliable contributor across our mobile projects.",
    author: "Team Lead",
    role: "Technology Sales Pvt. Ltd.",
  },
  {
    quote: "Strong grasp of state management and real-time integrations. Shipped tracking features smoothly with Web Sockets and Google Maps.",
    author: "Engineering Manager",
    role: "Trackon GPS",
  },
  {
    quote: "A detail-oriented developer who picks things up fast. Built solid HRMS modules during the traineeship.",
    author: "Mentor",
    role: "Featherwebs",
  },
  {
    quote: "Collaborative and dependable in agile teams, with a consistent focus on responsive, user-centric UI.",
    author: "Product Colleague",
    role: "Mobile Team",
  },
];

async function main() {
  // Clear content tables first so running the seed twice doesn't duplicate rows.
  // User and Session are untouched.
  await prisma.$transaction([
    prisma.service.deleteMany(),
    prisma.project.deleteMany(),
    prisma.experience.deleteMany(),
    prisma.testimonial.deleteMany(),
  ]);

  await prisma.service.createMany({
    data: services.map((s, i) => ({ ...s, order: i })),
  });
  await prisma.project.createMany({
    data: projects.map((p, i) => ({ ...p, order: i, featured: true })),
  });
  await prisma.experience.createMany({
    data: experiences.map((e, i) => ({ ...e, order: i })),
  });
  await prisma.testimonial.createMany({
    data: testimonials.map((t, i) => ({ ...t, order: i })),
  });

  console.log("Seeded:", {
    services: await prisma.service.count(),
    projects: await prisma.project.count(),
    experiences: await prisma.experience.count(),
    testimonials: await prisma.testimonial.count(),
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());