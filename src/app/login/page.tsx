"use client";

import { useState, type FormEvent } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const result = await signIn("credentials", {
      email,
      password,
      redirect: false
    });

    setLoading(false);

    if (result?.error) {
      setError("Email ou senha inválidos.");
      return;
    }

    router.push("/dashboard");
    router.refresh();
  }

  return (
    <div className="flex min-h-screen w-full font-sans">
      <div className="hidden flex-[1.1] flex-col justify-center bg-wine px-16 py-16 text-cream-200 lg:flex">
        <p className="font-serif text-[42px] italic tracking-tight text-cream-50">Mari Boutique</p>
        <p className="mt-0.5 text-xs uppercase tracking-[0.15em] text-coral-light">Software</p>
        <p className="mt-1.5 font-serif text-2xl uppercase tracking-[0.25em] text-coral">Sync</p>
        <div className="my-7 h-px w-16 bg-coral" />
        <p className="max-w-sm text-[15px] leading-7 text-cream-400">
          Ferramenta interna de conciliação entre o SISloja e a loja online na Nuvemshop. Monitora estoque e
          fotos de produtos, sem substituir o ERP.
        </p>
      </div>

      <div className="flex flex-1 items-center justify-center bg-cream-200 p-8">
        <div className="w-full max-w-[360px]">
          <h1 className="font-serif text-[26px] font-medium text-ink">Acessar o sistema</h1>
          <p className="mb-7 mt-1.5 text-sm text-ink-muted">Entre com suas credenciais para continuar.</p>

          <form onSubmit={handleSubmit}>
            <label htmlFor="email" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-muted">
              Email
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mb-[18px] w-full rounded-md border border-cream-400 bg-cream-100 px-3.5 py-3 text-[15px] text-ink outline-none focus:border-coral"
              placeholder="voce@mariboutiq.com.br"
            />

            <label htmlFor="password" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-muted">
              Senha
            </label>
            <input
              id="password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mb-[18px] w-full rounded-md border border-cream-400 bg-cream-100 px-3.5 py-3 text-[15px] text-ink outline-none focus:border-coral"
              placeholder="••••••••"
            />

            {error && (
              <p className="mb-4 rounded-md bg-danger-bg px-3.5 py-2.5 text-sm text-danger-text">{error}</p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-md bg-coral py-[13px] text-[15px] font-semibold text-cream-50 transition hover:bg-coral-hover disabled:opacity-60"
            >
              {loading ? "Entrando..." : "Entrar"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
