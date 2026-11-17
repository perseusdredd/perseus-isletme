import Link from "next/link";
import { RegisterForm } from "@/components/forms";

export default function Page() {
  return (
    <>
      <p className="mb-6 text-sm text-neutral-600">Esnafın yapay zekâ asistanı</p>
      <RegisterForm inviteRequired={Boolean(process.env.SIGNUP_CODE)} />
      <p className="mt-4 text-center text-sm text-neutral-600">
        Zaten üye misin? <Link href="/giris" className="text-indigo-700 underline">Giriş yap</Link>
      </p>
    </>
  );
}
