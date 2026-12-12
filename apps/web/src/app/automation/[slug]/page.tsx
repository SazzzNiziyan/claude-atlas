import { redirect } from "next/navigation";

export default async function AutomationDetailRedirect({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  redirect(`/discover/${slug}`);
}
