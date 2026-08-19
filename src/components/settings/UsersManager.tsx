"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";

type UserRow = {
  id: string;
  name: string;
  email: string;
  role: "ADMIN" | "OPERATOR";
  active: boolean;
};

export function UsersManager({ users, currentUserId }: { users: UserRow[]; currentUserId: string }) {
  const router = useRouter();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "OPERATOR" as "ADMIN" | "OPERATOR" });
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setError(null);
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Falha ao criar usuário.");

      setForm({ name: "", email: "", password: "", role: "OPERATOR" });
      setShowForm(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao criar usuário.");
    } finally {
      setCreating(false);
    }
  }

  async function updateUser(id: string, data: Partial<{ role: "ADMIN" | "OPERATOR"; active: boolean; password: string }>) {
    setBusyId(id);
    try {
      const res = await fetch(`/api/users/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? "Falha ao atualizar usuário.");
      router.refresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Erro ao atualizar usuário.");
    } finally {
      setBusyId(null);
    }
  }

  async function removeUser(id: string) {
    if (!confirm("Remover este usuário definitivamente?")) return;
    setBusyId(id);
    try {
      const res = await fetch(`/api/users/${id}`, { method: "DELETE" });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? "Falha ao remover usuário.");
      router.refresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Erro ao remover usuário.");
    } finally {
      setBusyId(null);
    }
  }

  function resetPassword(id: string) {
    const password = prompt("Nova senha (mínimo 8 caracteres):");
    if (!password) return;
    if (password.length < 8) {
      alert("A senha precisa ter ao menos 8 caracteres.");
      return;
    }
    updateUser(id, { password });
  }

  return (
    <Card>
      <CardHeader
        title="Usuários"
        subtitle="Administrador tem acesso total; Operador só visualiza e executa sincronizações"
        action={
          <Button variant="secondary" onClick={() => setShowForm((v) => !v)}>
            {showForm ? "Cancelar" : "Novo usuário"}
          </Button>
        }
      />

      {showForm && (
        <form onSubmit={handleCreate} className="grid grid-cols-1 gap-3 border-b border-cream-300 px-6 py-4 sm:grid-cols-4">
          <input
            required
            placeholder="Nome"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="rounded-md border border-cream-400 bg-cream-100 px-3 py-2 text-sm text-ink outline-none focus:border-coral"
          />
          <input
            required
            type="email"
            placeholder="Email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="rounded-md border border-cream-400 bg-cream-100 px-3 py-2 text-sm text-ink outline-none focus:border-coral"
          />
          <input
            required
            type="password"
            placeholder="Senha (mín. 8 caracteres)"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            className="rounded-md border border-cream-400 bg-cream-100 px-3 py-2 text-sm text-ink outline-none focus:border-coral"
          />
          <select
            value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value as "ADMIN" | "OPERATOR" })}
            className="rounded-md border border-cream-400 bg-cream-100 px-3 py-2 text-sm text-ink outline-none focus:border-coral"
          >
            <option value="OPERATOR">Operador</option>
            <option value="ADMIN">Administrador</option>
          </select>
          {error && <p className="sm:col-span-4 text-sm text-danger-text">{error}</p>}
          <div className="sm:col-span-4">
            <Button type="submit" disabled={creating}>
              {creating ? "Criando..." : "Criar usuário"}
            </Button>
          </div>
        </form>
      )}

      <div className="divide-y divide-cream-300">
        {users.map((user) => (
          <div key={user.id} className="flex flex-wrap items-center justify-between gap-3 px-6 py-3.5">
            <div>
              <p className="font-medium text-ink">
                {user.name} {user.id === currentUserId && <span className="text-xs text-ink-muted">(você)</span>}
              </p>
              <p className="text-xs text-ink-muted">{user.email}</p>
            </div>

            <div className="flex items-center gap-2">
              {!user.active && <Badge tone="neutral">Inativo</Badge>}
              <select
                value={user.role}
                disabled={busyId === user.id || user.id === currentUserId}
                onChange={(e) => updateUser(user.id, { role: e.target.value as "ADMIN" | "OPERATOR" })}
                className="filter-select"
              >
                <option value="OPERATOR">Operador</option>
                <option value="ADMIN">Administrador</option>
              </select>
              <Button variant="secondary" disabled={busyId === user.id} onClick={() => resetPassword(user.id)}>
                Redefinir senha
              </Button>
              <Button
                variant="secondary"
                disabled={busyId === user.id || user.id === currentUserId}
                onClick={() => updateUser(user.id, { active: !user.active })}
              >
                {user.active ? "Desativar" : "Ativar"}
              </Button>
              <Button
                variant="danger"
                disabled={busyId === user.id || user.id === currentUserId}
                onClick={() => removeUser(user.id)}
              >
                Remover
              </Button>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
