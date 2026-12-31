import Link from "next/link";

const link =
  "inline-flex min-h-12 items-center text-sm text-muted underline-offset-4 hover:text-foreground hover:underline";

/** The feedback link shows only once NEXT_PUBLIC_FEEDBACK_URL is set. */
export function DashboardFooter() {
  const feedbackUrl = process.env.NEXT_PUBLIC_FEEDBACK_URL;
  return (
    <footer className="mt-auto flex flex-wrap justify-center gap-x-6 border-t border-line pt-4">
      <Link href="/pricing" className={link}>
        Pricing
      </Link>
      {feedbackUrl && (
        <a href={feedbackUrl} className={link}>
          Feedback / Report a Bug
        </a>
      )}
    </footer>
  );
}
