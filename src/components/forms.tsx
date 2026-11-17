"use client";

import { useActionState } from "react";
import { login, register, saveBusiness, type FormState } from "@/lib/actions";

const input =
  "w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-base text-neutral-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200";
const btn =
  "w-full rounded-lg bg-indigo-600 px-4 py-2.5 font-medium text-white hover:bg-indigo-700 disabled:opacity-60";

function Field({ label, name, type = "text", required, defaultValue, textarea }: {
  label: string; name: string; type?: string; required?: boolean; defaultValue?: string; textarea?: boolean;
}) {
  return (
    <label className="block space-y-1">
      <span className="text-sm font-medium text-neutral-700">{label}</span>
      {textarea ? (
        <textarea name={name} rows={3} defaultValue={defaultValue} className={input} />
      ) : (
        <input name={name} type={type} required={required} defaultValue={defaultValue} className={input} />
      )}
    </label>
  );
}

function Err({ s }: { s: FormState }) {
  return s?.error ? <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{s.error}</p> : null;
}

export function LoginForm() {
  const [s, a, pending] = useActionState(login, undefined);
  return (
    <form action={a} className="space-y-4">
      <Field label="E-posta" name="email" type="email" required />
      <Field label="Şifre" name="password" type="password" required />
      <Err s={s} />
      <button className={btn} disabled={pending}>{pending ? "Giriliyor..." : "Giriş yap"}</button>
    </form>
  );
}

export function RegisterForm({ inviteRequired = false }: { inviteRequired?: boolean }) {
  const [s, a, pending] = useActionState(register, undefined);
  return (
    <form action={a} className="space-y-4">
      <Field label="Ad soyad" name="name" required />
      <Field label="E-posta" name="email" type="email" required />
      <Field label="Şifre (en az 8 karakter)" name="password" type="password" required />
      {inviteRequired && <Field label="Davet kodu" name="code" required />}
      <Err s={s} />
      <button className={btn} disabled={pending}>{pending ? "Kaydediliyor..." : "Kayıt ol"}</button>
    </form>
  );
}

export type BusinessValues = {
  name?: string; category?: string; city?: string; description?: string | null;
  tone?: string; phone?: string | null; website?: string | null;
};

export function BusinessForm({ v = {} }: { v?: BusinessValues }) {
  const [s, a, pending] = useActionState(saveBusiness, undefined);
  return (
    <form action={a} className="space-y-4">
      <Field label="İşletme adı" name="name" required defaultValue={v.name} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Kategori (örnek: kafe, kuaför)" name="category" required defaultValue={v.category} />
        <Field label="Şehir" name="city" required defaultValue={v.city} />
      </div>
      <Field label="İşletme hakkında" name="description" textarea defaultValue={v.description ?? ""} />
      <label className="block space-y-1">
        <span className="text-sm font-medium text-neutral-700">Yanıt tonu</span>
        <select name="tone" defaultValue={v.tone ?? "samimi"} className={input}>
          <option value="samimi">Samimi</option>
          <option value="resmi">Resmi</option>
          <option value="enerjik">Enerjik</option>
        </select>
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Telefon" name="phone" defaultValue={v.phone ?? ""} />
        <Field label="Web sitesi" name="website" defaultValue={v.website ?? ""} />
      </div>
      <Err s={s} />
      <button className={btn} disabled={pending}>{pending ? "Kaydediliyor..." : "Kaydet"}</button>
    </form>
  );
}
