"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";

interface Division {
  id: number;
  name: string;
  slug: string;
  isDefault: boolean;
}

interface Admin {
  id: number;
  username: string;
}

const inputCls =
  "w-full px-3 py-2 border border-slate-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-slate-500 focus:border-transparent";
const btnRed =
  "flex-shrink-0 bg-red-600 text-white text-sm font-medium px-4 py-2 rounded hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors";

function DivisionCard({ div, onChange }: { div: Division; onChange: () => void }) {
  const [admins, setAdmins] = useState<Admin[]>([]);
  const [u, setU] = useState("");
  const [p, setP] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const loadAdmins = useCallback(async () => {
    const res = await fetch(`/api/dev/divisions/${div.id}/admins`);
    if (res.ok) setAdmins(await res.json());
  }, [div.id]);

  useEffect(() => {
    loadAdmins();
  }, [loadAdmins]);

  async function call(url: string, method: string, body?: unknown) {
    setBusy(true);
    setErr("");
    try {
      const res = await fetch(url, {
        method,
        headers: body ? { "Content-Type": "application/json" } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        setErr(d.error || "Gagal");
        return false;
      }
      return true;
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="bg-white rounded-lg border border-slate-200 shadow-sm p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-slate-800">{div.name}</span>
          <span className="text-xs text-slate-400">/{div.slug}</span>
          {div.isDefault && (
            <span className="text-xs font-medium px-1.5 py-0.5 rounded bg-red-100 text-red-700">default</span>
          )}
        </div>
        <div className="flex gap-2">
          {!div.isDefault && (
            <button
              onClick={async () => {
                if (await call(`/api/dev/divisions/${div.id}`, "PATCH", { isDefault: true })) onChange();
              }}
              disabled={busy}
              className="text-xs text-slate-500 hover:text-slate-800 underline"
            >
              Jadikan default
            </button>
          )}
          {!div.isDefault && (
            <button
              onClick={async () => {
                if (!confirm(`Hapus divisi ${div.name}?`)) return;
                if (await call(`/api/dev/divisions/${div.id}`, "DELETE")) onChange();
              }}
              disabled={busy}
              className="text-xs text-red-500 hover:text-red-700 underline"
            >
              Hapus divisi
            </button>
          )}
        </div>
      </div>

      <div>
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Akun Admin</p>
        <div className="space-y-1.5 mb-2">
          {admins.length === 0 && <span className="text-xs text-slate-400">Belum ada admin.</span>}
          {admins.map((a) => (
            <div
              key={a.id}
              className="flex items-center justify-between px-2.5 py-1.5 rounded border border-slate-200 bg-slate-50 text-xs text-slate-700"
            >
              <span>{a.username}</span>
              <button
                onClick={async () => {
                  if (await call(`/api/dev/divisions/${div.id}/admins`, "DELETE", { userId: a.id })) loadAdmins();
                }}
                disabled={busy}
                className="text-slate-400 hover:text-red-500"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
        <div className="flex gap-2">
          <input className={inputCls} placeholder="Username admin" value={u} onChange={(e) => setU(e.target.value)} />
          <input className={inputCls} placeholder="Password (min 6)" value={p} onChange={(e) => setP(e.target.value)} />
          <button
            onClick={async () => {
              if (await call(`/api/dev/divisions/${div.id}/admins`, "POST", { username: u.trim(), password: p })) {
                setU("");
                setP("");
                loadAdmins();
              }
            }}
            disabled={busy || !u.trim() || p.length < 6}
            className={btnRed}
          >
            Tambah
          </button>
        </div>
        {err && <p className="mt-1 text-xs text-red-600 font-medium">{err}</p>}
      </div>
    </div>
  );
}

export default function DevPage() {
  const router = useRouter();
  const [divisions, setDivisions] = useState<Division[]>([]);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/dev/divisions");
    if (res.ok) setDivisions(await res.json());
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function addDivision() {
    if (!name.trim()) return;
    setBusy(true);
    setErr("");
    try {
      const res = await fetch("/api/dev/divisions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim() }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        setErr(d.error || "Gagal menambah divisi");
        return;
      }
      setName("");
      load();
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-800">Panel Developer</h1>
          <p className="text-sm text-slate-500 mt-0.5">Kelola divisi dan akun admin</p>
        </div>
        <button onClick={logout} className="text-xs text-slate-500 hover:text-slate-800 underline">
          Keluar
        </button>
      </div>

      <div className="bg-white rounded-lg border border-slate-200 shadow-sm p-4">
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Tambah Divisi</p>
        <div className="flex gap-2">
          <input
            className={inputCls}
            placeholder="Nama divisi (mis. Stamping)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addDivision()}
          />
          <button onClick={addDivision} disabled={busy || !name.trim()} className={btnRed}>
            Tambah
          </button>
        </div>
        {err && <p className="mt-1 text-xs text-red-600 font-medium">{err}</p>}
      </div>

      <div className="space-y-3">
        {divisions.map((d) => (
          <DivisionCard key={d.id} div={d} onChange={load} />
        ))}
      </div>
    </div>
  );
}
