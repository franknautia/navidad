import { Suspense } from "react";
import { LoginForm } from "@/components/LoginForm";

export default function Page() {
  return <Suspense><LoginForm kind="admin" title="Panel del anfitrión" /></Suspense>;
}
