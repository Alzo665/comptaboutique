import Link from "next/link";
import { exigerSession } from "@/lib/session";
import { deconnecter } from "../actions/auth";
import { Navigation } from "@/components/Navigation";

export default async function LayoutApp({ children }: { children: React.ReactNode }) {
  const s = await exigerSession();
  return (
    <div className="pb-20 sm:pb-0">
      <header className="sticky top-0 z-10 border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
          <div className="min-w-0">
            <p className="truncate font-bold text-marque-700">{s.boutique}</p>
            <p className="truncate text-xs text-gray-500">{s.nom}</p>
          </div>
          <Navigation />
          <div className="flex shrink-0 items-center gap-3">
            <Link href="/compte" className="text-sm text-gray-500 hover:text-gray-800">Mon compte</Link>
            <form action={deconnecter}>
              <button className="text-sm text-gray-500 hover:text-gray-800">Déconnexion</button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-6">{children}</main>
    </div>
  );
}
