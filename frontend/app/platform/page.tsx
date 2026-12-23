import type { Metadata } from "next";
import { Eyebrow, StatusPill } from "@/components/ui";

export const metadata: Metadata = { title: "Status" };

const ROWS: { name: string; does: string; status: "ok" | "warn" | "faint"; label: string }[] = [
  { name: "Reading your problem", does: "Reads text, PDFs and photos, then figures out which calculation fits and what numbers you've given.", status: "warn", label: "Working, improving" },
  { name: "Setting up the calculation", does: "Lays out exactly what will be calculated, with units, before anything runs.", status: "ok", label: "Working" },
  { name: "Calculations we support", does: "Six kinds of problems today: compressor cycling, cooling efficiency, drone hover, power transients, radio range, and pump performance.", status: "warn", label: "Six so far" },
  { name: "Double-checking results", does: "Every result is worked out a second way and checked against real-world limits.", status: "ok", label: "Working" },
  { name: "Turning results into dollars", does: "Showing what a result is worth in cost or savings.", status: "faint", label: "Not built yet" },
  { name: "A safety check before going live", does: "A final check that has to pass before a result is used outside this site.", status: "faint", label: "Not built yet" },
  { name: "Keeping a record", does: "A plain history of every request and decision, kept in a simple database for now.", status: "warn", label: "Basic" },
  { name: "This website", does: "Where you describe a problem, review it, and see the result.", status: "ok", label: "Working" },
  { name: "Accounts", does: "Signing in, teams, and permissions.", status: "faint", label: "Not built yet" },
];

export default function Platform() {
  return (
    <div className="mx-auto max-w-6xl px-6 pb-8 pt-16">
      <Eyebrow>Status</Eyebrow>
      <h1 className="mt-3 font-display text-[34px] font-semibold tracking-tight text-ink">What&rsquo;s working today</h1>
      <p className="mt-4 max-w-2xl text-[17px] text-muted">
        Here&rsquo;s an honest look at what&rsquo;s built so far, and what&rsquo;s still on the way.
      </p>
      <table className="mt-10 w-full border-t border-line text-left">
        <thead className="sr-only">
          <tr><th>Part</th><th>What it does</th><th>Status</th></tr>
        </thead>
        <tbody>
          {ROWS.map((r) => (
            <tr key={r.name} className="border-b border-line align-top">
              <th scope="row" className="w-64 py-5 pr-6 font-semibold text-ink">{r.name}</th>
              <td className="py-5 pr-6 text-muted">{r.does}</td>
              <td className="w-44 py-5 text-right"><StatusPill tone={r.status}>{r.label}</StatusPill></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
