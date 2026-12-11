"use client";

import { useState, useTransition } from "react";
import { deleteAppointmentRecord, updateAppointmentRecord } from "@/app/platform/data-upload/actions";
import { formatKSTDate } from "@/lib/format-kst";

export type AppointmentRowData = {
  id: string;
  date: Date;
  type: string | null;
  title: string | null;
  department: string | null;
  positionTitle: string | null;
  jobGrade: string | null;
  note: string | null;
};

/** <input type="date">용 값(YYYY-MM-DD). 화면 표시와 같은 한국시간 기준. */
function toDateValue(d: Date) {
  return new Date(new Date(d).getTime() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

const TEXT_FIELDS = [
  ["type", "구분"],
  ["title", "발령명"],
  ["department", "부서"],
  ["positionTitle", "직책"],
  ["jobGrade", "직급"],
  ["note", "비고"],
] as const;

function toForm(r: AppointmentRowData) {
  return {
    date: toDateValue(r.date),
    type: r.type ?? "",
    title: r.title ?? "",
    department: r.department ?? "",
    positionTitle: r.positionTitle ?? "",
    jobGrade: r.jobGrade ?? "",
    note: r.note ?? "",
  };
}

const inputClass = "w-full min-w-16 rounded border border-slate-300 px-2 py-1 text-sm";

export function AppointmentRow({ record, isAdmin }: { record: AppointmentRowData; isAdmin: boolean }) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(() => toForm(record));
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const set = (key: keyof ReturnType<typeof toForm>, value: string) => setForm((f) => ({ ...f, [key]: value }));

  function save() {
    const initial = toForm(record);
    startTransition(async () => {
      const result = await updateAppointmentRecord(record.id, {
        ...form,
        // 건드리지 않은 발령일은 보내지 않아 저장된 값을 그대로 둔다
        date: form.date === initial.date ? undefined : form.date,
      });
      if (result.error) {
        setError(result.error);
        return;
      }
      setError(null);
      setEditing(false);
    });
  }

  if (!editing) {
    return (
      <tr className="border-b border-slate-100 last:border-0">
        <td className="px-3 py-2 text-slate-500">{formatKSTDate(record.date)}</td>
        <td className="px-3 py-2">{record.type ?? "-"}</td>
        <td className="px-3 py-2">{record.title ?? "-"}</td>
        <td className="px-3 py-2 text-slate-500">{record.department ?? "-"}</td>
        <td className="px-3 py-2 text-slate-500">{record.positionTitle ?? "-"}</td>
        <td className="px-3 py-2 text-slate-500">{record.jobGrade ?? "-"}</td>
        <td className="px-3 py-2 text-slate-500">{record.note ?? "-"}</td>
        {isAdmin && (
          <td className="px-3 py-2 text-right whitespace-nowrap">
            <button
              type="button"
              onClick={() => {
                setForm(toForm(record));
                setError(null);
                setEditing(true);
              }}
              className="mr-3 text-xs text-brand-green-dark hover:underline"
            >
              수정
            </button>
            <form action={deleteAppointmentRecord.bind(null, record.id)} className="inline">
              <button type="submit" className="text-xs text-red-600 hover:underline">
                삭제
              </button>
            </form>
          </td>
        )}
      </tr>
    );
  }

  return (
    <tr className="border-b border-slate-100 bg-slate-50 last:border-0">
      <td className="px-2 py-2">
        <input aria-label="발령일" type="date" value={form.date} onChange={(e) => set("date", e.target.value)} className={inputClass} />
      </td>
      {TEXT_FIELDS.map(([key, label]) => (
        <td key={key} className="px-2 py-2">
          <input aria-label={label} value={form[key]} onChange={(e) => set(key, e.target.value)} className={inputClass} />
        </td>
      ))}
      <td className="px-2 py-2 text-right whitespace-nowrap">
        <button type="button" disabled={isPending} onClick={save} className="mr-3 text-xs font-medium text-brand-green-dark hover:underline disabled:opacity-50">
          저장
        </button>
        <button type="button" disabled={isPending} onClick={() => setEditing(false)} className="text-xs text-slate-500 hover:underline disabled:opacity-50">
          취소
        </button>
        {error && <p className="mt-1 text-xs whitespace-normal text-red-600">{error}</p>}
      </td>
    </tr>
  );
}
