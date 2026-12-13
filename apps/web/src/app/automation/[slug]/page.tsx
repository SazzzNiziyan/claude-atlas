import { redirect } from "next/navigation";
import { getAutomationBlueprintBySlug } from "@/lib/automation-blueprints";

export default async function AutomationDetailRedirect({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const blueprint = await getAutomationBlueprintBySlug(slug);
  if (blueprint) {
    redirect(`/build/automation/${blueprint.slug}`);
  }
  redirect(`/discover/${slug}`);
}
