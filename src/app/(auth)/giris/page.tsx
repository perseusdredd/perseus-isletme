import Link from "next/link";
import { LoginForm } from "@/components/forms";

export default function Page() {
  return (
    <>
      <h1 className="h-page">Tekrar hoş geldiniz</h1>
      <p className="mb-8 mt-2 text-soft">Hesabınıza giriş yapın.</p>
      <LoginForm />
      <p className="mt-6 text-center text-sm text-soft">
        Hesabınız yok mu? <Link href="/kayit" className="font-medium text-ink underline underline-offset-4">Kayıt olun</Link>
      </p>
    </>
  );
}
