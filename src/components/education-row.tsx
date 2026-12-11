"use client";

import { useState, useTransition } from "react";
import { deleteEducationRecord, updateEducationRecord } from "@/app/platform/data-upload/actions";
import { formatKSTDate } from "@/lib/format-kst";

const LEVELS = ["고등학교", "대학교", "대학원(석사)", "대학원(박사)"];

export type EducationRowData = {
  id: string;
  level: string;
  school: string | null;
  major: string | null;
  degree: string | null;
  admissionDate: Date | null;
  graduationDate: Date | null;
};

function fmtYearMonth(d: Date | null) {
  return d ? formatKSTDate(d, { year: "numeric", month: "2-digit" }) : "-";
}

/** <input type="month">용 값(YYYY-MM). 화면 표시와 같은 한국시간 기준. */
function toMonthValue(d: Date | null) {
  if (!d) return "";
  return new Date(new Date(d).getTime() + 9 * 60 * 60 * 1000).toISOString().slice(0, 7);
}

function toForm(r: EducationRowData) {
  return {
    level: r.level,
    school: r.school ?? "",
    major: r.major ?? "",
    degree: r.degree ?? "",
    admissionMonth: toMonthValue(r.admissionDate),
    graduationMonth: toMonthValue(r.graduationDate),
  };
}

const inputClass = "w-full min-w-20 rounded border border-slate-300 px-2 py-1 text-sm";

export function EducationRow({ record, isAdmin }: { record: EducationRowData; isAdmin: boolean }) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(() => toForm(record));
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const set = (key: keyof ReturnType<typeof toForm>, value: string) => setForm((f) => ({ ...f, [key]: value }));

  function save() {
    const initial = toForm(record);
    startTransition(async () => {
      const result = await updateEducationRecord(record.id, {
        level: form.level,
        school: form.school,
        major: form.major,
        degree: form.degree,
        // 건드리지 않은 날짜는 보내지 않아 저장된 값을 그대로 둔다
        admissionMonth: form.admissionMonth === initial.admissionMonth ? undefined : form.admissionMonth,
        graduationMonth: form.graduationMonth === initial.graduationMonth ? undefined : form.graduationMonth,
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
        <td className="px-3 py-2 font-medium">{record.level}</td>
        <td className="px-3 py-2 text-slate-500">{record.school || "-"}</td>
        <td className="px-3 py-2 text-slate-500">{record.major ?? "-"}</td>
        <td className="px-3 py-2 text-slate-500">{record.degree ?? "-"}</td>
        <td className="px-3 py-2 text-slate-500">{fmtYearMonth(record.admissionDate)}</td>
        <td className="px-3 py-2 text-slate-500">{fmtYearMonth(record.graduationDate)}</td>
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
            <form action={deleteEducationRecord.bind(null, record.id)} className="inline">
              <button type="submit" className="text-xs text-red-600 hover:underline">
                삭제
              </button>
            </form>
          </td>
        )}
      </tr>
    );
  }

  const levels = LEVELS.includes(record.level) ? LEVELS : [record.level, ...LEVELS];

  return (
    <tr className="border-b border-slate-100 bg-slate-50 last:border-0">
      <td className="px-2 py-2">
        <select value={form.level} onChange={(e) => set("level", e.target.value)} className={inputClass}>
          {levels.map((l) => (
            <option key={l} value={l}>
              {l}
            </option>
          ))}
        </select>
      </td>
      <td className="px-2 py-2">
        <input aria-label="학교명" value={form.school} onChange={(e) => set("school", e.target.value)} className={inputClass} />
      </td>
      <td className="px-2 py-2">
        <input aria-label="전공" value={form.major} onChange={(e) => set("major", e.target.value)} className={inputClass} />
      </td>
      <td className="px-2 py-2">
        <input aria-label="학위" value={form.degree} onChange={(e) => set("degree", e.target.value)} className={inputClass} />
      </td>
      <td className="px-2 py-2">
        <input aria-label="입학년월" type="month" value={form.admissionMonth} onChange={(e) => set("admissionMonth", e.target.value)} className={inputClass} />
      </td>
      <td className="px-2 py-2">
        <input aria-label="졸업년월" type="month" value={form.graduationMonth} onChange={(e) => set("graduationMonth", e.target.value)} className={inputClass} />
      </td>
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
