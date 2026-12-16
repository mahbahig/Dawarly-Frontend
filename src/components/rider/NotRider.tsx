import { Bike } from "lucide-react";
import { ButtonLink } from "@/components/ui";
import type { Messages } from "@/lib/i18n/messages/ar";

/** Someone signed in who is not an active rider: what this is and where to apply. */
export function NotRider({ t }: { t: Messages["riderApp"] }) {
  return (
    <section aria-labelledby="not-rider" className="flex flex-col items-start gap-4 py-6" data-testid="not-rider">
      <span aria-hidden="true" className="inline-flex size-14 items-center justify-center rounded-xl bg-brand-soft text-brand-ink">
        <Bike className="size-7" />
      </span>
      <h1 id="not-rider" className="text-2xl font-bold">
        {t.notRider.title}
      </h1>
      <p>{t.notRider.body}</p>
      <ButtonLink href="/#riders" size="xl">
        {t.notRider.apply}
      </ButtonLink>
    </section>
  );
}
