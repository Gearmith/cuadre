import { useTranslations } from "next-intl";
import { PageSkeleton } from "@/components/skeletons";

export default function Loading() {
  return <PageSkeleton title={useTranslations()("settings.title")} />;
}
