import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { SubmissionForm } from "@/components/marketplace/SubmissionForm";
import { Badge, Breadcrumbs } from "@/components/ui/primitives";

export const dynamic = "force-dynamic";

export default async function SubmitListingPage() {
  const session = await auth().catch(() => null);
  if (!session?.user) {
    redirect("/auth/signin");
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Marketplace", href: "/marketplace" },
          { label: "Submit Resource" },
        ]}
      />
      <Badge tone="terracotta">Marketplace Submission</Badge>
      <h1 className="font-editorial mt-3 text-4xl font-semibold text-ink">
        Submit a Tool, Agent, or Workflow
      </h1>
      <p className="mt-2 text-sm text-ink-muted">
        All submissions enter the moderation review queue before publication.
      </p>

      <div className="mt-8">
        <SubmissionForm />
      </div>
    </div>
  );
}
