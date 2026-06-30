import { Link } from "@tanstack/react-router";
import { Briefcase, CalendarDays, MapPin, Pencil } from "lucide-react";
import { usePublicProfile, type Profile } from "./queries";
import { StatusBadge } from "./status-badge";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "../../components/ui/avatar";
import { Button } from "../../components/ui/button";
import { Skeleton } from "../../components/ui/skeleton";
import { BackButton } from "../../components/custom-components/back-button";
import { monogram } from "../../lib/accent";

function formatJoined(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });
}

// The read-only profile card. `isMe` adds an Edit link to the account page.
export function ProfileCard({
  profile,
  isMe = false,
}: {
  profile: Profile;
  isMe?: boolean;
}) {
  return (
    <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
      {/* Brand cover — same gradient language as the account page. */}
      <div className="relative h-28 bg-[linear-gradient(105deg,oklch(0.93_0.05_287)_0%,oklch(0.985_0.015_287)_60%,oklch(1_0_0)_100%)] dark:bg-[linear-gradient(105deg,oklch(0.28_0.055_287)_0%,oklch(0.22_0.03_287)_60%,oklch(0.19_0.015_287)_100%)]">
        <div className="absolute inset-0 opacity-40 [background-image:radial-gradient(oklch(0.74_0.12_287)_1px,transparent_1px)] [background-size:22px_22px] dark:opacity-25 dark:[background-image:radial-gradient(oklch(0.62_0.12_287)_1px,transparent_1px)]" />
      </div>

      <div className="px-6 pb-6">
        {/* Avatar overlaps the cover; Edit sits on the same baseline. */}
        <div className="flex items-end justify-between gap-3">
          <Avatar className="-mt-12 size-24 border-[5px] border-card shadow-sm">
            {profile.image && <AvatarImage src={profile.image} alt="" />}
            <AvatarFallback className="text-2xl font-semibold text-primary">
              {monogram(profile.name)}
            </AvatarFallback>
          </Avatar>
          {isMe && (
            <Button variant="outline" size="sm" className="mb-1" asChild>
              <Link to="/account">
                <Pencil data-icon="inline-start" />
                Edit profile
              </Link>
            </Button>
          )}
        </div>

        <div className="mt-4 min-w-0">
          <h1 className="flex flex-wrap items-center gap-x-2 text-2xl font-semibold tracking-tight">
            <span className="truncate">{profile.name}</span>
            {profile.pronouns && (
              <span className="text-sm font-normal text-muted-foreground">
                {profile.pronouns}
              </span>
            )}
          </h1>
          {profile.jobTitle && (
            <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
              <Briefcase className="size-3.5 shrink-0" />
              {profile.jobTitle}
            </p>
          )}
        </div>

        <StatusBadge
          profile={profile}
          className="mt-3 rounded-lg border border-primary/15 bg-primary/5 px-3 py-1.5"
        />

        {profile.bio && (
          <p className="mt-5 text-sm leading-relaxed whitespace-pre-wrap text-foreground/90">
            {profile.bio}
          </p>
        )}

        <dl className="mt-5 flex flex-wrap gap-x-6 gap-y-2 border-t pt-5 text-sm text-muted-foreground">
          {profile.location && (
            <div className="flex items-center gap-1.5">
              <MapPin className="size-3.5 shrink-0" />
              {profile.location}
            </div>
          )}
          <div className="flex items-center gap-1.5">
            <CalendarDays className="size-3.5 shrink-0" />
            Joined {formatJoined(profile.createdAt)}
          </div>
        </dl>
      </div>
    </div>
  );
}

// Route-level read-only view for a teammate by id.
export function PublicProfile({ userId }: { userId: string }) {
  const { data: profile, isPending } = usePublicProfile(userId);
  if (isPending) return <Skeleton className="m-6 h-64 max-w-2xl" />;
  if (!profile)
    return <p className="p-6 text-sm text-muted-foreground">User not found.</p>;
  return (
    <div className="mx-auto max-w-2xl p-6">
      <BackButton />
      <ProfileCard profile={profile} />
    </div>
  );
}
