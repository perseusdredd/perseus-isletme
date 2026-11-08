export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-neutral-50 px-4 py-10">
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-sm ring-1 ring-neutral-200 sm:p-8">
        <h1 className="mb-1 text-2xl font-bold text-indigo-700">Perseus</h1>
        {children}
      </div>
    </main>
  );
}
