import { pages } from "@/lib/nav";
import Workspace from "@/features/workspace";
import { notFound } from "next/navigation";
export const dynamicParams = false;
type Props = { params: Promise<{ section: string }> };
export function generateStaticParams() {
  return pages.filter((p) => p.id).map((p) => ({ section: p.id }));
}
export async function generateMetadata({ params }: Props) {
  const { section } = await params;
  return { title: pages.find((x) => x.id === section)?.title };
}
export default async function Page({ params }: Props) {
  const { section } = await params;
  if (!pages.some((p) => p.id === section)) notFound();
  return <Workspace section={section} />;
}
