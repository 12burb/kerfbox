import { pageMetadata } from "@/lib/site";

// The page itself runs in the browser, so its title and description live here.
export const metadata = {
  ...pageMetadata({
    title: "Saved plan",
    description: "A plan you saved in this browser.",
    path: "/briefs",
  }),
  robots: { index: false },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
