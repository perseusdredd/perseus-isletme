export function LegalPage({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <article className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <h1 className="font-[family-name:var(--font-display)] text-3xl text-[#1d2a44]">{title}</h1>
      <p className="mt-2 text-sm text-[#1d2a44]/60">Son güncelleme: {updated}</p>
      <div className="mt-8 space-y-4 leading-7 text-[#1d2a44]/90 [&_h2]:mt-8 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-[#1d2a44] [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-6">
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
