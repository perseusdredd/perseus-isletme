"use client";

import { useActionState } from "react";
import { login, register, saveBusiness, type FormState } from "@/lib/actions";

const btn = "btn btn-primary w-full !py-3 text-[15px]";

function Field({ label, name, type = "text", required, defaultValue, textarea, placeholder }: {
  label: string; name: string; type?: string; required?: boolean; defaultValue?: string; textarea?: boolean; placeholder?: string;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium">{label}</span>
      {textarea ? (
        <textarea name={name} rows={3} defaultValue={defaultValue} placeholder={placeholder} className="field resize-y" />
      ) : (
        <input name={name} type={type} required={required} defaultValue={defaultValue} placeholder={placeholder} className="field" />
      )}
    </label>
  );
}

function Err({ s }: { s: FormState }) {
  return s?.error ? <p role="alert" className="rounded-xl bg-red/10 px-3.5 py-2.5 text-sm text-red-ink">{s.error}</p> : null;
}

export function LoginForm() {
  const [s, a, pending] = useActionState(login, undefined);
  return (
    <form action={a} className="space-y-4">
      <Field label="E-posta" name="email" type="email" required placeholder="ornek@isletme.com" />
      <Field label="Şifre" name="password" type="password" required />
      <Err s={s} />
      <button className={btn} disabled={pending}>{pending ? "Giriliyor…" : "Giriş yap"}</button>
    </form>
  );
}

export function RegisterForm({ inviteRequired = false }: { inviteRequired?: boolean }) {
  const [s, a, pending] = useActionState(register, undefined);
  return (
    <form action={a} className="space-y-4">
      <Field label="Ad soyad" name="name" required placeholder="Ayşe Yılmaz" />
      <Field label="E-posta" name="email" type="email" required placeholder="ornek@isletme.com" />
      <Field label="Şifre (en az 8 karakter)" name="password" type="password" required />
      {inviteRequired && <Field label="Davet kodu" name="code" required />}
      <Err s={s} />
      <button className={btn} disabled={pending}>{pending ? "Kaydediliyor…" : "Kayıt ol"}</button>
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
      <Field label="İşletme adı" name="name" required defaultValue={v.name} placeholder="Köşe Kafe" />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Kategori" name="category" required defaultValue={v.category} placeholder="kafe, kuaför, fırın" />
        <Field label="Şehir" name="city" required defaultValue={v.city} placeholder="İstanbul" />
      </div>
      <Field label="İşletme hakkında" name="description" textarea defaultValue={v.description ?? ""} placeholder="Mahalle kafesi, ev yapımı tatlılar, hafta sonu kahvaltı" />
      <label className="block space-y-1.5">
        <span className="text-sm font-medium">Yanıt tonu</span>
        <select name="tone" defaultValue={v.tone ?? "samimi"} className="field">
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
      <button className={btn} disabled={pending}>{pending ? "Kaydediliyor…" : "Kaydet"}</button>
    </form>
  );
}
