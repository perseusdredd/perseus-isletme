import { InboxClient } from "./inbox-client";

export default function Page() {
  return (
    <div className="space-y-3">
      <h1 className="text-2xl font-bold">Gelen Kutusu</h1>
      <InboxClient />
    </div>
  );
}
