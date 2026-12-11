"use client";

import { useState, useTransition } from "react";
import { updateUserEmail, updateUserTeam } from "./actions";

/** 이메일은 로그인 아이디라서 칸을 벗어나는 것만으로는 저장하지 않고, 저장 버튼을 눌러야 반영한다. */
export function EmailEditor({ userId, email }: { userId: string; email: string | null }) {
  const [saved, setSaved] = useState(email ?? "");
  const [val, setVal] = useState(email ?? "");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const changed = val.trim() !== saved;

  function save() {
    startTransition(async () => {
      const result = await updateUserEmail(userId, val);
      if (result.error) {
        setError(result.error);
        return;
      }
      setError(null);
      setSaved(val.trim());
      setVal(val.trim());
    });
  }

  return (
    <div className="flex flex-col gap-1">
      <input
        type="email"
        value={val}
        onChange={(e) => {
          setVal(e.target.value);
          setError(null);
        }}
        disabled={isPending}
        className="w-full max-w-60 rounded border border-transparent px-1.5 py-1 text-slate-600 hover:border-slate-300 focus:border-brand-green focus:outline-none disabled:opacity-50"
      />
      {changed && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            disabled={isPending}
            onClick={save}
            className="rounded bg-brand-green px-2 py-1 text-white hover:bg-brand-green-dark disabled:opacity-50"
          >
            저장
          </button>
          <button
            type="button"
            disabled={isPending}
            onClick={() => {
              setVal(saved);
              setError(null);
            }}
            className="rounded border border-slate-300 px-2 py-1 hover:bg-slate-100"
          >
            취소
          </button>
          <span className="text-slate-500">저장하면 로그인 아이디도 바뀝니다.</span>
        </div>
      )}
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}

export function TeamSelect({
  userId,
  teamId,
  teams,
}: {
  userId: string;
  teamId: string | null;
  teams: { id: string; name: string }[];
}) {
  const [val, setVal] = useState(teamId ?? "");
  const [isPending, startTransition] = useTransition();

  return (
    <select
      value={val}
      disabled={isPending}
      onChange={(e) => {
        const next = e.target.value;
        const name = teams.find((t) => t.id === next)?.name ?? "팀 없음";
        if (!window.confirm(`소속 팀을 "${name}"(으)로 바꿀까요?\n팀장 지정은 팀 관리 화면에서 따로 바꿔야 합니다.`)) return;
        setVal(next);
        startTransition(async () => {
          await updateUserTeam(userId, next);
        });
      }}
      className="rounded border border-slate-300 px-2 py-1 text-sm disabled:opacity-50"
    >
      <option value="">팀 없음</option>
      {teams.map((t) => (
        <option key={t.id} value={t.id}>
          {t.name}
        </option>
      ))}
    </select>
  );
}
