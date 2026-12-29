import type { Metadata } from "next";
import Link from "next/link";
import { PolicyPage } from "@/components/policy-page";
import { CONTACT_EMAIL } from "@/lib/site";

export const metadata: Metadata = { title: "Terms" };

export default function TermsPage() {
  return (
    <PolicyPage title="Terms" updated="December 29, 2026">
      <p>
        These terms cover your use of Tila Solutions (tila.solutions): live online classes and recorded courses taught by Tila from
        Syracuse, New York. By creating an account you agree to them.
      </p>
      <h2>Your account</h2>
      <p>
        Keep your password to yourself and your details up to date. Your account is for you alone; please don’t share course access with
        other people.
      </p>
      <h2>Live classes</h2>
      <p>
        Classes take place on a video call. The link is in your account and in your confirmation email. Times are shown in Eastern time. If
        you can’t make a class, cancel it from your account so the time can go to someone else.
      </p>
      <h2>Courses and payment</h2>
      <p>
        Prices are in US dollars. Card payments are handled by Stripe; Tila Solutions never sees or stores your card number. A course opens
        in your account as soon as the payment goes through, and stays there. Refunds are covered in the{" "}
        <Link href="/refunds">refund policy</Link>.
      </p>
      <h2>Course materials</h2>
      <p>
        Lessons, videos, notes and worksheets are Tila’s work. You can use them for your own learning, but please don’t copy, resell or
        publish them.
      </p>
      <h2>Changes</h2>
      <p>If these terms change, the date at the top of this page changes too. Using the site after that means you accept the new terms.</p>
      <h2>Contact</h2>
      <p>
        Questions about these terms: <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
      </p>
    </PolicyPage>
  );
}
