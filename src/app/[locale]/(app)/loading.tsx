import { Page } from "@/components/page";

export default function Loading() {
  const bar = "animate-pulse rounded-field bg-cell motion-reduce:animate-none";
  return (
    <Page
      head={
        <div aria-busy="true" className="flex flex-col gap-4">
          <div className={`${bar} h-9 w-44`} />
          <div className={`${bar} h-14 w-64 max-w-full`} />
        </div>
      }
    >
      <div className={`${bar} h-28 rounded-cell`} />
      <div>
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex min-h-[62px] items-center gap-3 border-t border-line first:border-0">
            <div className={`${bar} size-6 rounded-lg`} />
            <div className={`${bar} h-4 flex-1`} />
            <div className={`${bar} h-4 w-24`} />
          </div>
        ))}
      </div>
    </Page>
  );
}
