import { Suspense } from "react";
import { LoginForm } from "@/components/LoginForm";

export default function Page() {
  return <Suspense><LoginForm kind="demo" title="Esta demo es solo para el equipo" /></Suspense>;
}
