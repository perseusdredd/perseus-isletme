import { Logo, Mark } from "@/components/brand";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="grid min-h-[100svh] bg-paper lg:grid-cols-[1.1fr_1fr]">
      <aside className="leather relative isolate flex min-h-36 flex-col justify-between overflow-hidden p-5 text-white sm:p-8 lg:min-h-0 lg:p-10">
        <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
        <div className="w-fit rounded-full bg-black/35 px-4 py-2.5 ring-1 ring-white/10 backdrop-blur-md">
          <Logo tone="light" />
        </div>
        <div className="mt-10 hidden lg:block">
          <Mark size={44} tone="light" />
          <p className="h-display mt-6 max-w-lg text-[clamp(40px,4.6vw,72px)]">
            Çırağınız <span className="text-white/55">dükkânı bekliyor.</span>
          </p>
          <p className="mt-4 max-w-sm text-white/70">Önce izler, sonra taslak hazırlar. Siz güvendikçe işi devralır.</p>
        </div>
        <p className="meta hidden !text-white/45 lg:block">(perseus) · isletme.numanbayram.com</p>
      </aside>
      <section className="flex items-start justify-center px-5 py-10 sm:items-center sm:px-8">
        <div className="w-full max-w-sm">{children}</div>
      </section>
    </main>
  );
}
