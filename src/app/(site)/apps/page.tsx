import { redirect } from "next/navigation";

/** Wszystkie projekty są na stronie głównej. */
export default function AppsIndexPage() {
  redirect("/");
}
