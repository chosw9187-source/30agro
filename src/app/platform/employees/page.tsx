import { prisma } from "@/lib/prisma";
import { checkModuleAccess, getEmployeeListScopeFilter } from "@/lib/permissions";
import { NoModuleAccess } from "@/components/no-module-access";
import { activePrismaWhere } from "@/lib/hr-analytics";
import { loadEmployeeCard } from "@/lib/employee-card-loader";
import { EmployeeCardContent } from "@/components/employee-card-content";
import {
  EmployeeTreeExplorerProvider,
  EmployeeTreeFilterPanel,
  EmployeeSummaryListPanel,
  type TeamLite,
  type EmployeeLite,
} from "./employee-tree-explorer";

export const dynamic = "force-dynamic";

const BASE_PATH = "/platform/employees";

export default async function EmployeeDirectoryPage({
  searchParams,
}: {
  searchParams: Promise<{ userId?: string }>;
}) {
  if (!(await checkModuleAccess("EMPLOYEES"))) {
    return <NoModuleAccess title="직원정보 조회" />;
  }

  const params = await searchParams;
  const selectedUserId = (params.userId ?? "").trim();

  const scopeFilter = await getEmployeeListScopeFilter();

  const [teams, employees, selectedCard] = await Promise.all([
    prisma.team.findMany({
      where: { active: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true, businessUnit: true, division: true },
    }),
    prisma.user.findMany({
      where: {
        AND: [...(scopeFilter ? [scopeFilter] : []), activePrismaWhere(), { hiddenFromDirectory: false }],
      },
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        employeeNumber: true,
        email: true,
        position: true,
        birthDate: true,
        hireDate: true,
        jobGrade: true,
        gender: true,
        employmentType: true,
        jobFamily: true,
        educationRecords: { select: { school: true, major: true } },
        school: true,
        major: true,
        teamId: true,
        team: { select: { id: true, name: true, businessUnit: true, division: true } },
        businessUnit: true,
        division: true,
      },
    }),
    selectedUserId ? loadEmployeeCard(selectedUserId) : Promise.resolve(null),
  ]);

  return (
    <div className="flex flex-col gap-3 lg:h-[calc(100dvh-152px)] lg:min-h-[520px]">
      <div className="shrink-0">
        <h1 className="text-2xl font-semibold">직원정보 조회</h1>
        <p className="mt-1 text-sm text-slate-600">
          왼쪽 조직도에서 부서나 인원을 체크하면 가운데에 대상자 목록이 나타납니다. 이름을 클릭하면 오른쪽에 인사카드가 표시됩니다. (재직자만 표시됩니다)
        </p>
      </div>

      <EmployeeTreeExplorerProvider
        teams={teams as TeamLite[]}
        employees={employees as EmployeeLite[]}
        basePath={BASE_PATH}
        focusedUserId={selectedUserId}
      >
        {/*
          좁은 화면에서는 세 칸을 위아래로 쌓는다. 가로로 두면 390px 화면에서
          가운데·오른쪽 칸이 화면 밖으로 밀려 잘린 채 남는다 — 예전에는 본문이
          자기 안에서 옆으로 굴러 겨우 볼 수 있었지만, 그 가로 스크롤 자체가
          화면에 막대를 하나 더 만들던 원인이었다.

          왼쪽 두 칸의 폭은 rem 이 아니라 px 로 고정한다. globals.css 가
          1024px 이상에서 루트 폰트를 21.3px 로 키우는데, 폭을 rem 으로 잡으면
          (w-60=15rem, w-80=20rem) 320px·426px 로 함께 부풀어 두 칸이 화면
          크기와 무관하게 746px 를 먹는다. 그만큼은 전부 인사카드에서 빠지는
          자리라 1366px 노트북에서 카드에 184px 밖에 남지 않았다.

          높이를 화면에 묶는 것은 lg 이상에서만 한다. 좁은 화면에서도 묶어
          두면 조직도·목록 칸이 shrink-0이라 자리를 다 가져가고, 인사카드는
          남은 몇십 픽셀에 갇혀 제 안에서만 굴러서 읽을 수가 없다. 좁은
          화면에서는 문서가 통째로 스크롤되고 인사카드는 내용만큼 늘어난다.
          대신 위 두 칸은 55vh/45vh로 묶어 둔다 — 안 묶으면 30개 팀 트리가 통째로
          펼쳐져 카드가 화면 몇 개 아래로 밀려난다.
        */}
        <div className="flex flex-col gap-3 lg:min-h-0 lg:flex-1 lg:flex-row">
          <aside className="flex max-h-[55vh] w-full shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-white lg:max-h-none lg:w-[240px]">
            <EmployeeTreeFilterPanel />
          </aside>

          <div className="flex max-h-[45vh] w-full shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-white lg:max-h-none lg:w-[300px]">
            <EmployeeSummaryListPanel />
          </div>

          {/*
            id는 목록의 이름 링크가 `?userId=...#card`로 걸어 두는 앵커다.
            같은 페이지 안에서의 이동이라 Next는 스크롤 위치를 그대로 두는데,
            좁은 화면에서는 카드가 목록 한참 아래라 눌러도 아무 일도 안 일어난
            것처럼 보인다. 해시가 있으면 앵커로 내려간다.
          */}
          <div
            id="card"
            className="min-w-0 scroll-mt-4 rounded-lg border border-slate-200 bg-white p-4 lg:flex-1 lg:overflow-y-auto"
          >
            {!selectedUserId ? (
              <div className="flex min-h-[200px] flex-col items-center justify-center gap-1 text-center text-sm text-slate-400 lg:h-full">
                <p>가운데 목록에서 이름을 클릭하면</p>
                <p>여기에 인사카드가 표시됩니다</p>
              </div>
            ) : !selectedCard?.allowed ? (
              <div className="flex min-h-[200px] flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-500 lg:h-full">
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-500">접근 권한 없음</span>
                <p>이 직원의 상세 정보는 본인, 임원급, 인사팀, 또는 같은 팀의 팀장만 볼 수 있습니다.</p>
              </div>
            ) : !selectedCard.employee ? (
              <div className="flex min-h-[200px] items-center justify-center text-sm text-slate-500 lg:h-full">직원을 찾을 수 없습니다.</div>
            ) : (
              // key가 없으면 다른 직원을 눌러도 입력칸에 앞사람 값이 남고, 그대로 저장될 수 있다
              <EmployeeCardContent
                key={selectedCard.employee.id}
                employee={selectedCard.employee}
                isAdmin={selectedCard.isAdmin}
                teams={selectedCard.teams}
              />
            )}
          </div>
        </div>
      </EmployeeTreeExplorerProvider>
    </div>
  );
}
