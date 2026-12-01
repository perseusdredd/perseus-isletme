export function LegalPage({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <article className="mx-auto max-w-3xl px-5 pb-24 pt-32 sm:px-6">
      <p className="meta">Son güncelleme: {updated}</p>
      <h1 className="h-section mt-4">{title}</h1>
      <div className="mt-10 space-y-4 leading-7 text-ink/80 [&_a]:text-red-ink [&_h2]:mt-10 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:tracking-[-0.03em] [&_h2]:text-ink [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-6">
        {children}
      </div>
    </article>
  );
}

export function contactEmail(): string | null {
  return process.env.CONTACT_EMAIL?.trim() || null;
}

export function ContactLine() {
  const mail = contactEmail();
  return mail ? <a className="underline" href={`mailto:${mail}`}>{mail}</a> : <span>uygulamadaki destek kanalı</span>;
}
