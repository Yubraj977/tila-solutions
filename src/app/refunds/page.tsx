import type { Metadata } from "next";
import { PolicyPage } from "@/components/policy-page";
import { CONTACT_EMAIL } from "@/lib/site";

export const metadata: Metadata = { title: "Refunds" };

export default function RefundsPage() {
  return (
    <PolicyPage title="Refunds" updated="December 29, 2026">
      <h2>Courses</h2>
      <p>
        If a course isn’t right for you, email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> within 14 days of buying it and
        you’ll get a full refund. Once refunded, the course is removed from your account.
      </p>
      <h2>Live classes</h2>
      <p>
        You can cancel a booked class from your account at any time before it starts. If Tila has to cancel a class, you’ll be told by email
        and can book another time.
      </p>
      <h2>How refunds are paid</h2>
      <p>Refunds go back to the card you paid with. Your bank may take 5 to 10 business days to show it.</p>
    </PolicyPage>
  );
}
