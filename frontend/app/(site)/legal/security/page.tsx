import type { Metadata } from "next";
import { LegalPage } from "@/components/LegalPage";

export const metadata: Metadata = { title: "Security" };

export default function SecurityPage() {
  return (
    <LegalPage
      title="Security"
      notice="This page states the security posture of the software in this release honestly, including what has not been built. It is published so that an operator can judge what this release is suitable for. It is not a claim of compliance with any standard."
      sections={[
        {
          heading: "In this release",
          body: [
            "Every value submitted to a calculation model is validated before it is used: each declared input must be present, be a finite number of the correct type, and fall inside a declared range, or the request is refused naming the input at fault.",
            "The browser communicates only with this site's own origin. The calculation service is reached by a server-side proxy, so it does not need to be exposed to the public internet and no cross-origin access is granted to it.",
            "A problem statement is treated as data, never as instructions. When the optional language-model reader is enabled it can only select a model that already exists in the registry and propose values for it; it cannot introduce an equation, write code or cause anything to be computed, and a person confirms its proposal before any calculation runs.",
            "Request history is append-only. Steps are added, not edited or removed. Approved work is locked against further change, and a result whose verification failed cannot be approved at all.",
          ],
        },
        {
          heading: "Not built in this release",
          body: [
            "There is no authentication, no authorization and no separation of data between clients. Anyone who can reach a deployment can read every request on it.",
            "Records are held in a local SQLite database intended for development. There is no production database, no encryption at rest, and no backup or recovery procedure.",
            "There is no rate limiting and no audit of administrative access.",
          ],
        },
        {
          heading: "What this release is suitable for",
          body: [
            "Demonstration and evaluation using synthetic or non-confidential values. Confidential client information must not be submitted to a shared deployment until authentication and client data separation have been implemented.",
          ],
        },
        {
          heading: "Reporting a problem",
          body: [
            "If you believe you have found a security weakness, please report it privately to AGX Technologies rather than disclosing it publicly, and allow time for it to be addressed.",
          ],
        },
      ]}
    />
  );
}
