import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center gap-6 px-4 py-12">
      <h1 className="text-4xl font-bold text-indigo-700">Perseus</h1>
      <p className="text-lg text-neutral-700">
        Yerel esnaf icin yapay zeka destekli yorum, sosyal medya ve reklam yonetimi. Ajan once izler, sonra hazirlar,
        guvendikce yapar.
      </p>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Link href="/kayit" className="rounded-lg bg-indigo-600 px-5 py-3 text-center font-medium text-white">Ucretsiz basla</Link>
        <Link href="/giris" className="rounded-lg border border-neutral-300 px-5 py-3 text-center font-medium">Giris yap</Link>
      </div>
    </main>
  );
}
