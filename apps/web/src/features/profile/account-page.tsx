import { useState, type ReactNode } from "react";
import { useRouter } from "@tanstack/react-router";
import { toast } from "sonner";
import {
  ArrowLeft,
  BriefcaseBusiness,
  Camera,
  ExternalLink,
  Eye,
  IdCard,
  MapPin,
  Pencil,
  Sparkles,
  Smile,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import type { UpdateProfileInput, UserStatus } from "@cadence/types";
import { ApiError } from "../../lib/api";
import { useProfile, useUpdateProfile, type Profile } from "./queries";
import { AvatarUploader } from "./avatar-uploader";
import { STATUS_PRESETS, CLEAR_OPTIONS, activeStatus } from "./status";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Textarea } from "../../components/ui/textarea";
import { Spinner } from "../../components/ui/spinner";
import { Skeleton } from "../../components/ui/skeleton";
import { Field, FieldGroup, FieldLabel } from "../../components/ui/field";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "../../components/ui/avatar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../components/ui/select";
import { cn } from "../../lib/utils";
import { monogram } from "../../lib/accent";

const STATUS_MESSAGE_LIMIT = 120;
const BIO_LIMIT = 160;

export function AccountPage() {
  const { data: profile, isPending } = useProfile();
  if (isPending) return <Skeleton className="m-6 h-[44rem] max-w-6xl" />;
  if (!profile)
    return (
      <p className="p-6 text-sm text-muted-foreground">Profile not found.</p>
    );
  return <AccountForm key={profile.id} profile={profile} />;
}

function AccountForm({ profile }: { profile: Profile }) {
  const update = useUpdateProfile();
  const router = useRouter();
  const [name, setName] = useState(profile.name);
  const [jobTitle, setJobTitle] = useState(profile.jobTitle ?? "");
  const [pronouns, setPronouns] = useState(profile.pronouns ?? "");
  const [location, setLocation] = useState(profile.location ?? "");
  const [bio, setBio] = useState(profile.bio ?? "");
  const [status, setStatus] = useState<UserStatus | "none">(
    activeStatus(profile) ?? "none",
  );
  const [statusMessage, setStatusMessage] = useState(
    profile.statusMessage ?? "",
  );
  const [clearMinutes, setClearMinutes] = useState("none");

  const hasStatus = status !== "none";
  const selectedStatus = hasStatus ? STATUS_PRESETS[status] : null;
  const SelectedStatusIcon = selectedStatus?.icon;
  const displayName = name.trim() || profile.name;
  const displayJobTitle = jobTitle.trim() || "Product Designer";
  const displayPronouns = pronouns.trim();
  const displayLocation = location.trim();
  const displayStatusMessage = statusMessage.trim() || "What's happening?";

  function save() {
    const trimmedName = name.trim();
    if (!trimmedName) {
      toast.error("Name is required");
      return;
    }
    const minutes = clearMinutes === "none" ? null : Number(clearMinutes);
    const patch: UpdateProfileInput = {
      name: trimmedName,
      jobTitle: jobTitle.trim() || null,
      pronouns: pronouns.trim() || null,
      location: location.trim() || null,
      bio: bio.trim() || null,
      status: hasStatus ? status : null,
      statusMessage: hasStatus ? statusMessage.trim() || null : null,
      statusClearAt:
        hasStatus && minutes
          ? new Date(Date.now() + minutes * 60_000).toISOString()
          : null,
    };
    update.mutate(patch, {
      onSuccess: () => toast.success("Profile saved"),
      onError: (e) =>
        toast.error(
          e instanceof ApiError ? e.message : "Could not save profile",
        ),
    });
  }

  return (
    <div className="h-[calc(100svh-4rem)] overflow-y-auto">
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
        <Button
          variant="ghost"
          size="sm"
          className="-ml-2 mb-4 text-muted-foreground"
          onClick={() => router.history.back()}
        >
          <ArrowLeft data-icon="inline-start" />
          Back
        </Button>
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">
            Profile settings
          </h1>
          <p className="mt-2 text-base text-muted-foreground">
            Manage your personal information and how you appear to teammates.
          </p>
        </div>

        <section className="relative mt-6 overflow-hidden rounded-xl border bg-[linear-gradient(105deg,oklch(0.93_0.05_287)_0%,oklch(0.985_0.015_287)_52%,oklch(1_0_0)_100%)] p-5 shadow-sm sm:p-6 dark:bg-[linear-gradient(105deg,oklch(0.28_0.055_287)_0%,oklch(0.22_0.03_287)_52%,oklch(0.19_0.015_287)_100%)]">
          <div className="absolute inset-x-0 bottom-0 h-28 bg-[radial-gradient(80%_85%_at_25%_100%,oklch(0.88_0.075_287)_0%,transparent_62%)] dark:bg-[radial-gradient(80%_85%_at_25%_100%,oklch(0.5_0.12_287)_0%,transparent_62%)]" />
          <div className="absolute top-0 right-0 h-36 w-80 opacity-40 [background-image:radial-gradient(oklch(0.74_0.12_287)_1px,transparent_1px)] [background-size:22px_22px] dark:opacity-25 dark:[background-image:radial-gradient(oklch(0.62_0.12_287)_1px,transparent_1px)]" />
          <AvatarUploader
            profile={profile}
            className="relative flex flex-col gap-6 md:grid md:grid-cols-[9.5rem_minmax(0,1fr)_auto] md:items-center"
            avatarClassName="size-28 border-[6px] border-background shadow-sm"
            fallbackClassName="text-4xl font-semibold text-primary"
          >
            {({ openPicker, isPending }) => (
              <>
                <div className="min-w-0">
                  <h2 className="truncate text-2xl font-semibold tracking-tight">
                    {displayName}
                  </h2>
                  <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-base text-muted-foreground">
                    <span>{displayJobTitle}</span>
                    {displayLocation && (
                      <>
                        <span aria-hidden="true">•</span>
                        <span>{displayLocation}</span>
                      </>
                    )}
                  </p>
                  {displayPronouns && (
                    <span className="mt-2 inline-flex rounded-md border bg-background/70 px-2 py-0.5 text-sm text-muted-foreground">
                      {displayPronouns}
                    </span>
                  )}
                </div>
                <div className="md:text-right">
                  <Button
                    variant="outline"
                    type="button"
                    className="bg-background/85"
                    disabled={isPending}
                    onClick={openPicker}
                  >
                    <Camera data-icon="inline-start" />
                    Change photo
                  </Button>
                  <p className="mt-2 text-sm text-muted-foreground">
                    JPG or PNG, up to 2 MB.
                  </p>
                </div>
              </>
            )}
          </AvatarUploader>
        </section>

        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
          <div className="space-y-6">
            <section className="rounded-xl border bg-card p-5 shadow-sm">
              <div className="flex items-center justify-between gap-4">
                <h2 className="text-xl font-semibold tracking-tight">Status</h2>
                <span className="inline-flex size-10 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
                  <Sparkles className="size-5" />
                </span>
              </div>

              <FieldGroup className="mt-5 gap-5">
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field>
                    <FieldLabel htmlFor="status">Current status</FieldLabel>
                    <Select
                      value={status}
                      onValueChange={(v) => setStatus(v as UserStatus | "none")}
                    >
                      <SelectTrigger
                        id="status"
                        className="h-10 w-full bg-background"
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">No status</SelectItem>
                        {Object.entries(STATUS_PRESETS).map(([key, preset]) => {
                          const Icon = preset.icon;
                          return (
                            <SelectItem key={key} value={key}>
                              <Icon className={preset.color} />
                              {preset.label}
                            </SelectItem>
                          );
                        })}
                      </SelectContent>
                    </Select>
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="clear">Clear after</FieldLabel>
                    <Select
                      value={clearMinutes}
                      onValueChange={setClearMinutes}
                      disabled={!hasStatus}
                    >
                      <SelectTrigger
                        id="clear"
                        className="h-10 w-full bg-background"
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {CLEAR_OPTIONS.map((opt) => (
                          <SelectItem
                            key={opt.label}
                            value={
                              opt.minutes === null
                                ? "none"
                                : String(opt.minutes)
                            }
                          >
                            {opt.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                </div>
                <Field>
                  <FieldLabel htmlFor="statusMessage">
                    Status message
                  </FieldLabel>
                  <div className="relative">
                    <Textarea
                      id="statusMessage"
                      className="min-h-24 resize-none bg-background pr-16"
                      placeholder="What's happening?"
                      maxLength={STATUS_MESSAGE_LIMIT}
                      disabled={!hasStatus}
                      value={statusMessage}
                      onChange={(e) => setStatusMessage(e.target.value)}
                    />
                    <span className="absolute right-4 bottom-4 text-sm text-muted-foreground">
                      {statusMessage.length}/{STATUS_MESSAGE_LIMIT}
                    </span>
                  </div>
                </Field>
              </FieldGroup>
            </section>

            <section className="rounded-xl border bg-card p-5 shadow-sm">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <UserRound className="size-5 text-primary" />
                  <h2 className="text-xl font-semibold tracking-tight">
                    Details
                  </h2>
                </div>
                <Button
                  variant="outline"
                  type="button"
                  className="border-primary/25 bg-primary/5 text-primary hover:bg-primary/10 hover:text-primary"
                  onClick={() => document.getElementById("name")?.focus()}
                >
                  <Pencil data-icon="inline-start" />
                  Edit
                </Button>
              </div>

              <FieldGroup className="mt-5 gap-5">
                <IconField icon={IdCard}>
                  <Field>
                    <FieldLabel htmlFor="name">Full name</FieldLabel>
                    <Input
                      id="name"
                      className="h-10 bg-background"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </Field>
                </IconField>
                <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_12rem]">
                  <IconField icon={BriefcaseBusiness}>
                    <Field>
                      <FieldLabel htmlFor="jobTitle">Job title</FieldLabel>
                      <Input
                        id="jobTitle"
                        className="h-10 bg-background"
                        placeholder="Product Designer"
                        value={jobTitle}
                        onChange={(e) => setJobTitle(e.target.value)}
                      />
                    </Field>
                  </IconField>
                  <Field>
                    <FieldLabel htmlFor="pronouns">Pronouns</FieldLabel>
                    <Input
                      id="pronouns"
                      className="h-10 bg-background"
                      placeholder="she/her"
                      value={pronouns}
                      onChange={(e) => setPronouns(e.target.value)}
                    />
                  </Field>
                </div>
                <IconField icon={MapPin}>
                  <Field>
                    <FieldLabel htmlFor="location">Location</FieldLabel>
                    <Input
                      id="location"
                      className="h-10 bg-background"
                      placeholder="Bengaluru, IN"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                    />
                  </Field>
                </IconField>
                <IconField icon={Smile}>
                  <Field>
                    <FieldLabel htmlFor="bio">Bio</FieldLabel>
                    <div className="relative">
                      <Textarea
                        id="bio"
                        className="min-h-28 resize-none bg-background pr-16"
                        placeholder="A sentence or two about you."
                        maxLength={BIO_LIMIT}
                        value={bio}
                        onChange={(e) => setBio(e.target.value)}
                      />
                      <span className="absolute right-4 bottom-4 text-sm text-muted-foreground">
                        {bio.length}/{BIO_LIMIT}
                      </span>
                    </div>
                  </Field>
                </IconField>
              </FieldGroup>
            </section>
          </div>

          <aside className="space-y-6">
            <section className="rounded-xl border bg-card p-6 shadow-sm">
              <span className="inline-flex size-14 items-center justify-center rounded-full bg-primary/15 text-primary">
                <Eye className="size-7" />
              </span>
              <h2 className="mt-5 text-xl font-semibold tracking-tight">
                Your profile is visible to
              </h2>
              <p className="mt-2 text-xl leading-relaxed text-muted-foreground">
                teammates in your workspace.
              </p>
              <Button
                variant="link"
                className="mt-5 h-auto p-0 text-base"
                asChild
              >
                <a href="/account">
                  Learn more
                  <ExternalLink data-icon="inline-end" />
                </a>
              </Button>
            </section>

            <section className="rounded-xl border bg-card p-5 shadow-sm">
              <h2 className="text-xl font-semibold tracking-tight">
                Profile preview
              </h2>
              <div className="mt-5 overflow-hidden rounded-xl border bg-[linear-gradient(140deg,oklch(0.965_0.028_287)_0%,oklch(1_0_0)_54%,oklch(0.94_0.045_287)_100%)] px-5 py-6 text-center dark:bg-[linear-gradient(140deg,oklch(0.25_0.04_287)_0%,oklch(0.2_0.02_287)_54%,oklch(0.27_0.05_287)_100%)]">
                <div className="relative mx-auto w-fit">
                  <Avatar className="size-24 border-[5px] border-background shadow-sm">
                    {profile.image && (
                      <AvatarImage src={profile.image} alt="" />
                    )}
                    <AvatarFallback className="text-3xl font-semibold text-primary">
                      {monogram(displayName)}
                    </AvatarFallback>
                  </Avatar>
                  <span className="absolute right-2 bottom-2 size-5 rounded-full border-2 border-background bg-emerald-500" />
                </div>
                <h3 className="mt-4 text-xl font-semibold tracking-tight">
                  {displayName}
                </h3>
                <p className="mt-2 text-sm text-muted-foreground">
                  {displayJobTitle}
                </p>
                <p className="mt-1 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
                  {displayPronouns && <span>{displayPronouns}</span>}
                  {displayPronouns && displayLocation && (
                    <span aria-hidden="true">•</span>
                  )}
                  {displayLocation && <span>{displayLocation}</span>}
                </p>
                {selectedStatus && SelectedStatusIcon && (
                  <span className="mt-4 inline-flex items-center gap-2 rounded-lg border border-primary/20 bg-primary/10 px-3 py-2 text-sm font-medium text-primary">
                    <SelectedStatusIcon
                      className={cn("size-4", selectedStatus.color)}
                    />
                    {selectedStatus.label}
                  </span>
                )}
                <p className="mt-4 text-sm text-muted-foreground">
                  {displayStatusMessage}
                </p>
              </div>
            </section>
          </aside>
        </div>

        <div className="mt-6 flex justify-end">
          <Button
            onClick={save}
            disabled={update.isPending}
            className="h-12 min-w-40 bg-[linear-gradient(135deg,oklch(0.62_0.22_282),oklch(0.52_0.23_282))] shadow-sm hover:opacity-90"
          >
            {update.isPending && <Spinner data-icon="inline-start" />}
            Save changes
          </Button>
        </div>
      </div>
    </div>
  );
}

function IconField({
  icon: Icon,
  children,
}: {
  icon: LucideIcon;
  children: ReactNode;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-[1.25rem_minmax(0,1fr)]">
      <Icon className="mt-8 hidden size-5 text-muted-foreground sm:block" />
      {children}
    </div>
  );
}
