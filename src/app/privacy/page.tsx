import type { Metadata } from "next";
import { PolicyPage } from "@/components/policy-page";
import { CONTACT_EMAIL } from "@/lib/site";

export const metadata: Metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <PolicyPage title="Privacy" updated="December 29, 2026">
      <p>This page explains what Tila Solutions keeps about you, why, and who helps run the site.</p>
      <h2>What we keep</h2>
      <ul>
        <li>Your name, email address and, if you add it, your phone number.</li>
        <li>The classes you book, the courses you join or buy, and which lessons you’ve marked as done.</li>
        <li>A record of each payment: the amount, the date and the course. Not your card details.</li>
      </ul>
      <h2>Why</h2>
      <p>
        To run your account: to show your classes and courses, send booking confirmations, class reminders and receipts, and reset your
        password when you ask. We don’t sell your information or use it for advertising.
      </p>
      <h2>Who helps run the site</h2>
      <ul>
        <li>
          <strong>Supabase</strong> stores accounts and course data.
        </li>
        <li>
          <strong>Stripe</strong> takes card payments. Your card details go straight to Stripe.
        </li>
        <li>
          <strong>Resend</strong> sends the site’s emails.
        </li>
        <li>
          <strong>Vercel</strong> hosts the website.
        </li>
        <li>
          Lesson videos play from <strong>YouTube</strong> or <strong>Vimeo</strong>, which have their own privacy policies.
        </li>
      </ul>
      <h2>Cookies</h2>
      <p>The site uses cookies only to keep you signed in. There are no advertising or tracking cookies.</p>
      <h2>Your choices</h2>
      <p>
        You can change your details on your account page. To see everything we hold about you, or to have your account deleted, email{" "}
        <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>. Payment records may need to be kept for tax reasons.
      </p>
    </PolicyPage>
  );
}
