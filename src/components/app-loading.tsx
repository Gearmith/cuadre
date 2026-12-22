"use client";

import { usePathname } from "@/i18n/navigation";
import { Bar, PageSkeleton, RowsSkeleton } from "./skeletons";

/** El Resumen empieza en verde: su pantalla de carga también, para que no haya un salto de color. */
export function AppLoading() {
  if (usePathname() !== "/") return <PageSkeleton />;
  return (
    <div aria-busy="true" className="flex flex-1 flex-col">
      <div className="on-green -mx-5 -mt-[26px] rounded-b-[38px] px-5 pt-[26px] pb-4 max-md:bg-[linear-gradient(160deg,var(--green-1),var(--green-2))] md:m-0 md:p-0 md:pb-4">
        <div className="flex h-[366px] flex-col gap-4 md:h-[440px]">
          <Bar className="my-3 h-5 w-44" />
          <Bar className="h-5 w-28" />
          <Bar className="h-14 w-64 max-w-full" />
        </div>
      </div>
      <div className="mt-6 flex flex-col gap-7 md:-mx-8 md:mt-0 md:flex-1 md:rounded-[28px] md:bg-bg md:px-8 md:py-7">
        <Bar className="h-28 rounded-cell" />
        <RowsSkeleton />
      </div>
    </div>
  );
}
