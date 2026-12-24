import type { Metadata } from "next";
import { LegalPage } from "@/components/LegalPage";

export const metadata: Metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy"
      notice="This page states how the software in this release actually handles data, verified against the source. It is a factual description of current behaviour, not a finalised privacy policy, and must be reviewed by a qualified adviser before AGX Technologies offers the platform commercially."
      sections={[
        {
          heading: "What a request stores",
          body: [
            "Submitting a problem creates a request record containing the text you typed, the calculation model that was proposed, the values confirmed for it, the result, every verification check and the decision made about it. Each record carries a SHA-256 fingerprint of its mathematical structure.",
            "Records are held so a request can be reopened and reviewed later. Steps are appended to a request's history and are not edited or deleted once written.",
          ],
        },
        {
          heading: "Attached files",
          body: [
            "The contents of a file you attach are read to extract the values it states, and are then discarded. The file itself is not stored. What is kept with the request is the file name, its reported type, its size in bytes and a SHA-256 fingerprint of its contents.",
            "Attachments are limited to five files of up to twenty megabytes each.",
          ],
        },
        {
          heading: "Accounts and tracking",
          body: [
            "This release has no sign-in, no user accounts and no analytics or advertising trackers. It sets no cookies of its own.",
            "Because there are no accounts, requests in this release are not separated per client. Do not submit confidential information to a shared deployment.",
          ],
        },
        {
          heading: "External processing",
          body: [
            "By default the platform reads a problem statement with a keyword-based reader that runs entirely on the server handling your request, with no external service involved.",
            "An optional interpreter can send a problem statement to an external language model provider. It is inactive unless an operator supplies an API key, and this deployment states which reader is in use on the workbench.",
          ],
        },
      ]}
    />
  );
}
