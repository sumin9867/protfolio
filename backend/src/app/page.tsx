import { redirect } from "next/navigation";

// The public portfolio is the Vite site in frontend/. This backend only serves
// the API and the admin CMS, so its home page just sends you to the login.
export default function Home() {
  redirect("/admin");
}
