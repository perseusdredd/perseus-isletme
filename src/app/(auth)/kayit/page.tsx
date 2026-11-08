import Link from "next/link";
import { RegisterForm } from "@/components/forms";

export default function Page() {
  return (
    <>
      <p className="mb-6 text-sm text-neutral-600">Esnafin yapay zeka asistani</p>
      <RegisterForm />
      <p className="mt-4 text-center text-sm text-neutral-600">
        Zaten uye misin? <Link href="/giris" className="text-indigo-700 underline">Giris yap</Link>
      </p>
    </>
  );
}
