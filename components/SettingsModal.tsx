"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";

interface OptionRow {
  id: number;
  value: string;
}

interface Operator {
  id: number;
  username: string;
}

interface SettingsModalProps {
  onClose: () => void;
  onSaved: () => void;
}

interface Notice {
  text: string;
  kind: "success" | "error";
}

type Gate = "loading" | "denied" | "ok";

export default function SettingsModal({ onClose, onSaved }: SettingsModalProps) {
  const router = useRouter();
  const [gate, setGate] = useState<Gate>("loading");
  const [divisionName, setDivisionName] = useState<string>("");

  const [lines, setLines] = useState<OptionRow[]>([]);
  const [pics, setPics] = useState<OptionRow[]>([]);
  const [newLine, setNewLine] = useState("");
  const [newPic, setNewPic] = useState("");

  const [operators, setOperators] = useState<Operator[]>([]);
  const [newOpUser, setNewOpUser] = useState("");
  const [newOpPass, setNewOpPass] = useState("");

  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  const fetchOptions = useCallback(async () => {
    const res = await fetch("/api/options");
    if (!res.ok) return;
    const data = await res.json();
    setLines(data.lines ?? []);
    setPics(data.pics ?? []);
  }, []);

  const fetchOperators = useCallback(async () => {
    const res = await fetch("/api/admin/operators");
    if (!res.ok) return;
    setOperators(await res.json());
  }, []);

  useEffect(() => {
    (async () => {
      const res = await fetch("/api/auth/me");
      const me = await res.json().catch(() => ({}));
      if (me.authenticated && me.role === "admin") {
        setDivisionName(me.divisionName ?? "");
        setGate("ok");
        fetchOptions();
        fetchOperators();
      } else {
        setGate("denied");
      }
    })();
  }, [fetchOptions, fetchOperators]);

  async function handleAdd(type: "line" | "pic") {
    const value = type === "line" ? newLine : newPic;
    if (!value.trim()) return;
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch("/api/options", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, value: value.trim() }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setNotice({ text: data.error || "Gagal menyimpan", kind: "error" });
      } else {
        setNotice({ text: "Berhasil ditambahkan", kind: "success" });
        if (type === "line") setNewLine("");
        else setNewPic("");
        fetchOptions();
        onSaved();
      }
    } catch {
      setNotice({ text: "Terjadi kesalahan", kind: "error" });
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(id: number) {
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch("/api/options", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setNotice({ text: data.error || "Gagal menghapus", kind: "error" });
      } else {
        setNotice({ text: "Berhasil dihapus", kind: "success" });
        fetchOptions();
        onSaved();
      }
    } catch {
      setNotice({ text: "Terjadi kesalahan", kind: "error" });
    } finally {
      setBusy(false);
    }
  }

  async function handleAddOperator() {
    if (!newOpUser.trim() || !newOpPass) return;
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/operators", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: newOpUser.trim(), password: newOpPass }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setNotice({ text: data.error || "Gagal menambah operator", kind: "error" });
      } else {
        setNotice({ text: "Operator ditambahkan", kind: "success" });
        setNewOpUser("");
        setNewOpPass("");
        fetchOperators();
      }
    } catch {
      setNotice({ text: "Terjadi kesalahan", kind: "error" });
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteOperator(id: number) {
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/operators", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setNotice({ text: data.error || "Gagal menghapus operator", kind: "error" });
      } else {
        setNotice({ text: "Operator dihapus", kind: "success" });
        fetchOperators();
      }
    } catch {
      setNotice({ text: "Terjadi kesalahan", kind: "error" });
    } finally {
      setBusy(false);
    }
  }

  const inputCls =
    "w-full px-3 py-2 border border-slate-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-slate-500 focus:border-transparent";

  const chip = (row: OptionRow, onDel: (id: number) => void, title: string) => (
    <span
      key={row.id}
      className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 bg-slate-50 text-xs text-slate-700"
    >
      {row.value}
      <button
        onClick={() => onDel(row.id)}
        disabled={busy}
        title={title}
        className="text-slate-400 hover:text-red-500 transition-colors"
      >
        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </span>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 bg-red-600 border-b border-red-700 rounded-t-lg sticky top-0">
          <h2 className="text-base font-semibold text-white">
            Pengaturan{divisionName ? ` — ${divisionName}` : ""}
          </h2>
          <button onClick={onClose} className="text-red-100 hover:text-white transition-colors">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="px-6 py-5 space-y-4">
          {gate === "loading" && <p className="text-sm text-slate-500">Memuat...</p>}

          {gate === "denied" && (
            <div className="space-y-4">
              <p className="text-sm text-slate-600">
                Hanya admin divisi yang bisa membuka pengaturan. Silakan login sebagai admin.
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => router.push("/login")}
                  className="flex-1 bg-red-600 text-white text-sm font-medium py-2 rounded hover:bg-red-700 transition-colors"
                >
                  Ke halaman login
                </button>
                <button
                  onClick={onClose}
                  className="flex-1 border border-slate-300 text-slate-600 text-sm font-medium py-2 rounded hover:bg-slate-50 transition-colors"
                >
                  Tutup
                </button>
              </div>
            </div>
          )}

          {gate === "ok" && (
            <>
              {notice && (
                <div
                  className={`flex items-center gap-2 px-3 py-2 border rounded text-xs font-medium ${
                    notice.kind === "success"
                      ? "bg-white border-red-600 text-red-700"
                      : "bg-red-50 border-red-200 text-red-700"
                  }`}
                >
                  {notice.text}
                </div>
              )}

              {/* Line */}
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Line</p>
                <div className="flex flex-wrap gap-1.5 mb-2.5">
                  {lines.length === 0 && <span className="text-xs text-slate-400">Belum ada line.</span>}
                  {lines.map((l) => chip(l, handleDelete, "Hapus line"))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newLine}
                    onChange={(e) => setNewLine(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleAdd("line")}
                    className={inputCls}
                    placeholder="Tambah line baru..."
                  />
                  <button
                    onClick={() => handleAdd("line")}
                    disabled={busy || !newLine.trim()}
                    className="flex-shrink-0 bg-red-600 text-white text-sm font-medium px-4 py-2 rounded hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    Tambah
                  </button>
                </div>
              </div>

              {/* PIC Perbaikan */}
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">PIC Perbaikan</p>
                <div className="flex flex-wrap gap-1.5 mb-2.5">
                  {pics.length === 0 && <span className="text-xs text-slate-400">Belum ada PIC.</span>}
                  {pics.map((p) => chip(p, handleDelete, "Hapus PIC"))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newPic}
                    onChange={(e) => setNewPic(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleAdd("pic")}
                    className={inputCls}
                    placeholder="Tambah PIC baru..."
                  />
                  <button
                    onClick={() => handleAdd("pic")}
                    disabled={busy || !newPic.trim()}
                    className="flex-shrink-0 bg-red-600 text-white text-sm font-medium px-4 py-2 rounded hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    Tambah
                  </button>
                </div>
              </div>

              {/* Akun Operator */}
              <div className="border-t border-slate-100 pt-4">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Akun Operator</p>
                <div className="space-y-1.5 mb-2.5">
                  {operators.length === 0 && <span className="text-xs text-slate-400">Belum ada operator.</span>}
                  {operators.map((op) => (
                    <div
                      key={op.id}
                      className="flex items-center justify-between px-2.5 py-1.5 rounded border border-slate-200 bg-slate-50 text-xs text-slate-700"
                    >
                      <span>{op.username}</span>
                      <button
                        onClick={() => handleDeleteOperator(op.id)}
                        disabled={busy}
                        title="Hapus operator"
                        className="text-slate-400 hover:text-red-500 transition-colors"
                      >
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newOpUser}
                    onChange={(e) => setNewOpUser(e.target.value)}
                    className={inputCls}
                    placeholder="Username operator"
                  />
                  <input
                    type="text"
                    value={newOpPass}
                    onChange={(e) => setNewOpPass(e.target.value)}
                    className={inputCls}
                    placeholder="Password (min 6)"
                  />
                  <button
                    onClick={handleAddOperator}
                    disabled={busy || !newOpUser.trim() || newOpPass.length < 6}
                    className="flex-shrink-0 bg-red-600 text-white text-sm font-medium px-4 py-2 rounded hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    Tambah
                  </button>
                </div>
              </div>

              <div className="pt-1">
                <button
                  onClick={onClose}
                  className="w-full border border-slate-300 text-slate-600 text-sm font-medium py-2 rounded hover:bg-slate-50 transition-colors"
                >
                  Tutup
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
