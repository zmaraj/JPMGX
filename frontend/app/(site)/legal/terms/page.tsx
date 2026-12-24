import type { Metadata } from "next";
import { LegalPage } from "@/components/LegalPage";

export const metadata: Metadata = { title: "Terms" };

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms"
      notice="Commercial terms of service for AGX Technologies have not been finalised. Rather than publish placeholder terms, this page states the conditions that actually govern use of the platform in its present form. Binding terms must be drafted and reviewed by a qualified adviser before the platform is offered commercially."
      sections={[
        {
          heading: "What a result is",
          body: [
            "A result published by the platform is a calculation performed on values supplied by the person making the request. It is not a measurement, and it is not a statement about equipment that AGX has inspected.",
            "Each result is recomputed by a separate algebraic route within the platform and tested against physical limits. Those checks establish that a calculation is internally consistent and physically plausible. They are not independent scientific or engineering validation by a third party, and AGX does not describe them as such.",
          ],
        },
        {
          heading: "What a result is not a substitute for",
          body: [
            "Results do not replace review by a qualified engineer, inspection of the equipment, or instrumentation. They must not be relied upon for safety-critical decisions.",
            "Where the evidence supplied cannot determine a quantity, the platform reports it as undetermined. An undetermined quantity must not be treated as a finding.",
          ],
        },
        {
          heading: "Availability",
          body: [
            "This is an early release offered for demonstration. Availability is not guaranteed, and the platform may change or be withdrawn without notice.",
          ],
        },
        {
          heading: "Certification",
          body: [
            "AGX Technologies holds no third-party certification or accreditation for this platform and claims none. Where a capability is still in development, the platform status page says so.",
          ],
        },
      ]}
    />
  );
}
