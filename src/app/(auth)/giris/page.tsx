import Link from "next/link";
import { LoginForm } from "@/components/forms";

export default function Page() {
  return (
    <>
      <p className="mb-6 text-sm text-neutral-600">Hesabınıza giriş yapın</p>
      <LoginForm />
      <p className="mt-4 text-center text-sm text-neutral-600">
        Hesabin yok mu? <Link href="/kayit" className="text-indigo-700 underline">Kayıt ol</Link>
      </p>
    </>
  );
}
