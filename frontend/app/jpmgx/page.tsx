import Link from "next/link";
import { ServiceStatus } from "@/components/ServiceStatus";
import { WorkbenchDomains } from "@/components/WorkbenchDomains";

export default function WorkbenchHome() {
  return (
    <div className="mx-auto max-w-[1400px] px-5 py-10 lg:px-8 lg:py-14">
      <div className="grid gap-10 lg:grid-cols-[1fr_20rem] lg:gap-16">
        <div>
          <h1 className="serif text-[clamp(1.875rem,3.4vw,2.5rem)] leading-[1.1] text-navy">
            Engineering workbench
          </h1>
          <p className="mt-4 max-w-2xl text-[1.0625rem] leading-relaxed text-body">
            Describe a problem and JPMGX will propose a calculation model and the values it
            understood from your description. You confirm those values, the service computes the
            result and verifies it, and you decide what happens next.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/jpmgx/start"
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-brand px-6 text-[15px] font-medium text-navy transition-colors hover:bg-steel-light"
            >
              Start a new request
            </Link>
            <Link
              href="/jpmgx/runs"
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-rule-strong bg-white px-6 text-[15px] font-medium text-navy transition-colors hover:border-navy hover:bg-pale"
            >
              Open request history
            </Link>
          </div>

          <div className="mt-12">
            <h2 className="text-[13px] font-semibold text-body">Available calculations</h2>
            <p className="mt-1.5 text-[14px] text-body">
              Read from the model registry in the running service.
            </p>
            <div className="mt-5">
              <WorkbenchDomains />
            </div>
          </div>
        </div>

        <aside className="lg:border-l lg:border-rule lg:pl-10">
          <h2 className="text-[13px] font-semibold text-body">Service</h2>
          <div className="mt-4">
            <ServiceStatus />
          </div>

          <h2 className="mt-10 text-[13px] font-semibold text-body">How a request proceeds</h2>
          <ol className="mt-4 space-y-3.5 text-[14px] leading-relaxed text-body">
            {[
              "Describe the problem, or choose the equipment directly.",
              "Check the values that were understood from it.",
              "Run the calculation and read the verification record.",
              "Approve, reject, or ask for a revision.",
            ].map((step, i) => (
              <li key={step} className="flex gap-3">
                <span className="num shrink-0 text-faint">{String(i + 1).padStart(2, "0")}</span>
                <span>{step}</span>
              </li>
            ))}
          </ol>

          <p className="mt-8 border-t border-rule pt-5 text-[13px] leading-relaxed text-body">
            This release has no sign-in and does not separate requests between clients. Use
            synthetic or non-confidential values.{" "}
            <Link href="/legal/security" className="border-b border-brand pb-px text-navy">
              Security
            </Link>
          </p>
        </aside>
      </div>
    </div>
  );
}
