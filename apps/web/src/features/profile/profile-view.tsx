import { Link, useRouter } from "@tanstack/react-router";
import { ArrowLeft, Briefcase, CalendarDays, MapPin, Pencil } from "lucide-react";
import { usePublicProfile, type Profile } from "./queries";
import { StatusBadge } from "./status-badge";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "../../components/ui/avatar";
import { Button } from "../../components/ui/button";
import { Skeleton } from "../../components/ui/skeleton";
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
    <div className="rounded-lg border bg-card p-6 shadow-xs">
      <div className="flex items-start gap-4">
        <Avatar className="size-20">
          {profile.image && <AvatarImage src={profile.image} alt="" />}
          <AvatarFallback className="text-xl">
            {monogram(profile.name)}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h1 className="flex items-center gap-2 text-xl font-semibold tracking-tight">
                <span className="truncate">{profile.name}</span>
                {profile.pronouns && (
                  <span className="text-sm font-normal text-muted-foreground">
                    {profile.pronouns}
                  </span>
                )}
              </h1>
              {profile.jobTitle && (
                <p className="mt-0.5 flex items-center gap-1.5 text-sm text-muted-foreground">
                  <Briefcase className="size-3.5" />
                  {profile.jobTitle}
                </p>
              )}
            </div>
            {isMe && (
              <Button variant="outline" size="sm" asChild>
                <Link to="/account">
                  <Pencil data-icon="inline-start" />
                  Edit profile
                </Link>
              </Button>
            )}
          </div>
          <div className="mt-2">
            <StatusBadge profile={profile} />
          </div>
        </div>
      </div>

      {profile.bio && (
        <p className="mt-5 text-sm whitespace-pre-wrap text-foreground/90">
          {profile.bio}
        </p>
      )}

      <dl className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
        {profile.location && (
          <div className="flex items-center gap-1.5">
            <MapPin className="size-3.5" />
            {profile.location}
          </div>
        )}
        <div className="flex items-center gap-1.5">
          <CalendarDays className="size-3.5" />
          Joined {formatJoined(profile.createdAt)}
        </div>
      </dl>
    </div>
  );
}

// Route-level read-only view for a teammate by id.
export function PublicProfile({ userId }: { userId: string }) {
  const { data: profile, isPending } = usePublicProfile(userId);
  const router = useRouter();
  if (isPending) return <Skeleton className="m-6 h-64 max-w-2xl" />;
  if (!profile)
    return <p className="p-6 text-sm text-muted-foreground">User not found.</p>;
  return (
    <div className="mx-auto max-w-2xl p-6">
      <Button
        variant="ghost"
        size="sm"
        className="-ml-2 mb-4 text-muted-foreground"
        onClick={() => router.history.back()}
      >
        <ArrowLeft data-icon="inline-start" />
        Back
      </Button>
      <ProfileCard profile={profile} />
    </div>
  );
}
