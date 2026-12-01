import Link from "next/link";
import { RegisterForm } from "@/components/forms";

export default function Page() {
  return (
    <>
      <h1 className="h-page">Çırağınızı işe alın</h1>
      <p className="mb-8 mt-2 text-soft">Kayıt ücretsiz, kurulum birkaç dakika.</p>
      <RegisterForm inviteRequired={Boolean(process.env.SIGNUP_CODE)} />
      <p className="mt-6 text-center text-sm text-soft">
        Zaten üye misiniz? <Link href="/giris" className="font-medium text-ink underline underline-offset-4">Giriş yapın</Link>
      </p>
    </>
  );
}
