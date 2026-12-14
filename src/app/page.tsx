/** Placeholder until the landing page (F3). */
export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-(--container-max) flex-1 flex-col items-center justify-center gap-4 px-4 py-16 text-center">
      <h1 className="text-3xl font-bold text-brand">دورلي</h1>
      <p className="text-lg text-fg-muted">
        قطع غيار السيارات والموتوسيكلات من محلات موثوقة في الإسكندرية. قريباً.
      </p>
      <p lang="en" dir="ltr" className="text-sm text-fg-muted">
        Dawarly: car and motorcycle spare parts from trusted Alexandria shops. Coming soon.
      </p>
    </main>
  );
}
