import { Participant } from "@/components/participant/Participant";

export default async function Page({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <Participant code={decodeURIComponent(code).toUpperCase()} />;
}
