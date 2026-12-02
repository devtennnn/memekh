"use client";
import { useOptimistic, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { UserCheck, UserPlus } from "lucide-react";
import { toggleFollow } from "@/actions/follow";
import { useI18n } from "@/components/providers/i18n-provider";
import { useToast } from "@/components/providers/toast-provider";
import { Button, buttonVariants } from "@/components/ui/button";
import { errorMessage } from "@/lib/error-message";

export function FollowButton({ userId, initial, authed, nextPath }: { userId: string; initial: boolean; authed: boolean; nextPath: string }) {
  const { t } = useI18n();
  const toast = useToast();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [following, setFollowing] = useOptimistic(initial, (s: boolean) => !s);

  if (!authed) {
    return <Link href={`/login?next=${encodeURIComponent(nextPath)}`} className={buttonVariants({ variant: "primary" })}><UserPlus className="size-4" />{t.profile.follow}</Link>;
  }
  return (
    <Button
      variant={following ? "outline" : "primary"}
      aria-pressed={following}
      disabled={pending}
      onClick={() =>
        start(async () => {
          setFollowing(!following);
          const r = await toggleFollow(userId);
          if (!r.ok) toast(errorMessage(t, r.error), "error");
          router.refresh();
        })
      }
    >
      {following ? <UserCheck className="size-4" /> : <UserPlus className="size-4" />}
      {following ? t.profile.unfollow : t.profile.follow}
    </Button>
  );
}
