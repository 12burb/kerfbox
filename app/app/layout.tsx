import { pageMetadata } from "@/lib/site";

// The page itself runs in the browser, so its title and description live here.
export const metadata = {
  ...pageMetadata({
    title: "AI mode: research a brand with your own key",
    description: "Give it a web address and your own AI key, and get a strategy and a 7-day plan. No key? Answer a few questions instead.",
    path: "/app",
  }),
  robots: { index: false },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
