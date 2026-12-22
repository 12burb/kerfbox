import KerfView from "@/components/kerf/KerfView";
import { ButtonLink, JsonLd, PageTitle, Shell } from "@/components/site/Shell";
import { EXAMPLE_ANSWERS, buildGuidedKerf } from "@/lib/guided";
import { breadcrumbs, pageMetadata } from "@/lib/site";

export const dynamic = "force-static";

export const metadata = pageMetadata({
  title: "Example marketing plan for a small business",
  description:
    "See a one-page marketing strategy and 7-day plan for a made-up budgeting app, built with kerf.box's free guided questions and no AI.",
  path: "/example",
});

export default function ExamplePage() {
  const result = buildGuidedKerf(EXAMPLE_ANSWERS);
  if (!result.ok) throw new Error("The example answers no longer make a plan");
  return (
    <Shell wide>
      <JsonLd data={breadcrumbs({ name: "Example plan", path: "/example" })} />
      <PageTitle title="What you get: an example plan">
        <p>
          Tallybird and the competitors named here are made up. The plan is exactly what the guided questions produce from
          the answers someone at Tallybird might give.
        </p>
        <div className="pt-3">
          <ButtonLink href="/start" solid>Make your own</ButtonLink>
        </div>
      </PageTitle>
      <KerfView kerf={result.kerf} meta={{ guided: true }} templateOnly />
    </Shell>
  );
}
