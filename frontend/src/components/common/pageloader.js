import { PageSkeleton } from "@/components/common/skeletons";

export default function PageLoader({ variant = "default" }) {
    return <PageSkeleton variant={variant} />;
}
