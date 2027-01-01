import { ChevronRight } from "lucide-react";
import type { FeedRecap } from "@/hooks/use-room-recaps";
import { formatMinutes, formatTimeAgo } from "@/lib/duration";
import type { FormState } from "@/lib/form-state";
import { parseStudyKit } from "@/lib/study-kit";
import { ConfirmAction } from "./confirm-action";
import { StudyKitCard } from "./StudyKitCard";
import { card } from "./styles";

const pill = "rounded-full px-3 py-1 text-sm font-medium";

type RecapCardProps = {
  recap: FeedRecap;
  now: number;
  /** False where the quiz is already shown elsewhere on the page. */
  hasKit?: boolean;
  /** Only for the user's own. */
  onDelete?: () => Promise<FormState>;
};

export function RecapCard({
  recap,
  now,
  hasKit = true,
  onDelete,
}: RecapCardProps) {
  const studyKit = parseStudyKit(recap.study_kit);

  return (
    <li className={`${card} flex flex-col gap-3`}>
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="min-w-0 truncate font-semibold">{recap.authorName}</h3>
        <time
          dateTime={recap.created_at}
          className="shrink-0 text-sm text-muted"
        >
          {formatTimeAgo(recap.created_at, now)}
        </time>
      </div>
      <div className="flex flex-wrap gap-2">
        <span className={`${pill} bg-line`}>
          {formatMinutes(recap.duration_minutes)}
        </span>
        {recap.focus_tag && (
          <span className={`${pill} bg-accent/15 text-accent`}>
            {recap.focus_tag}
          </span>
        )}
      </div>
      {recap.ai_summary && (
        <ul className="flex flex-col gap-1.5 wrap-anywhere">
          {recap.ai_summary.split("\n").map((line, index) => (
            // Hanging indent, so wrapped lines align after the bullet.
            <li key={index} className="pl-4 -indent-4">
              {line}
            </li>
          ))}
        </ul>
      )}
      {hasKit && studyKit && <StudyKitCard kit={studyKit} />}
      {/* Photo-only recaps have no note. */}
      {recap.raw_note && (
        <details className="group">
          <summary className="inline-flex min-h-12 cursor-pointer list-none items-center gap-1 text-sm font-medium text-muted hover:text-foreground [&::-webkit-details-marker]:hidden">
            <ChevronRight
              className="size-4 transition-transform group-open:rotate-90"
              aria-hidden="true"
            />
            <span className="group-open:hidden">Show raw note</span>
            <span className="hidden group-open:inline">Hide raw note</span>
          </summary>
          <p className="border-l-2 border-line pl-4 whitespace-pre-wrap text-muted wrap-anywhere">
            {recap.raw_note}
          </p>
        </details>
      )}
      {onDelete && (
        <div className="self-end">
          <ConfirmAction
            trigger="Delete"
            triggerLabel={`Delete study log from ${formatTimeAgo(recap.created_at, now)}`}
            title="Delete this study log?"
            body={`Its note, quiz and ${formatMinutes(recap.duration_minutes)} of focus time will be gone for good. Your totals and streak may go down.`}
            confirmLabel="Delete"
            confirmVariant="danger"
            action={onDelete}
          />
        </div>
      )}
    </li>
  );
}
