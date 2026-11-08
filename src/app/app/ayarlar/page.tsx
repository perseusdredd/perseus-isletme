import Link from "next/link";

export default function Page() {
  return (
    <div className="space-y-2">
      <h1 className="text-2xl font-bold">Ayarlar</h1>
      <Link href="/app/onboarding" className="text-indigo-700 underline">Isletme bilgilerini duzenle</Link>
    </div>
  );
}
