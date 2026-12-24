import type { Metadata } from "next";
import Link from "next/link";
import { AppHeader } from "@/components/AppHeader";

export const metadata: Metadata = {
  title: { default: "JPMGX Workbench", template: "%s · JPMGX" },
  description:
    "Submit an engineering problem, confirm the values, run the calculation and review the verified result.",
};

export default function JpmgxLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-offwhite">
      <AppHeader />
      <main className="flex-1">{children}</main>
      <footer className="border-t border-rule bg-white">
        <div className="mx-auto max-w-[1400px] px-5 py-5 lg:px-8">
          <p className="max-w-4xl text-[13px] leading-relaxed text-body">
            Results are calculated from the values you supply. They are not measurements, they have
            not been independently validated by a third party, and they do not replace review by a
            qualified engineer.{" "}
            <Link href="/legal/terms" className="border-b border-brand pb-px text-navy">
              Terms
            </Link>
          </p>
        </div>
      </footer>
    </div>
  );
}
