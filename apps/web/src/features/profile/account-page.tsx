import { useState } from "react";
import { toast } from "sonner";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../components/ui/select";

export function AccountPage() {
  const { data: profile, isPending } = useProfile();
  if (isPending) return <Skeleton className="m-6 h-96 max-w-2xl" />;
  if (!profile)
    return <p className="p-6 text-sm text-muted-foreground">Profile not found.</p>;
  return <AccountForm key={profile.id} profile={profile} />;
}

function AccountForm({ profile }: { profile: Profile }) {
  const update = useUpdateProfile();
  const [name, setName] = useState(profile.name);
  const [jobTitle, setJobTitle] = useState(profile.jobTitle ?? "");
  const [pronouns, setPronouns] = useState(profile.pronouns ?? "");
  const [location, setLocation] = useState(profile.location ?? "");
  const [bio, setBio] = useState(profile.bio ?? "");
  const [status, setStatus] = useState<UserStatus | "none">(
    activeStatus(profile) ?? "none",
  );
  const [statusMessage, setStatusMessage] = useState(profile.statusMessage ?? "");
  const [clearMinutes, setClearMinutes] = useState("none");

  const hasStatus = status !== "none";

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
        toast.error(e instanceof ApiError ? e.message : "Could not save profile"),
    });
  }

  return (
    <div className="mx-auto max-w-2xl p-6">
      <h1 className="text-xl font-semibold tracking-tight">Your profile</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        This is how you appear to your teammates.
      </p>

      <div className="mt-6 flex flex-col gap-6">
        <section className="rounded-lg border bg-card p-5 shadow-xs">
          <AvatarUploader profile={profile} />
        </section>

        <section className="rounded-lg border bg-card p-5 shadow-xs">
          <h2 className="text-sm font-medium">Status</h2>
          <FieldGroup className="mt-3">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="status">Current status</FieldLabel>
                <Select
                  value={status}
                  onValueChange={(v) => setStatus(v as UserStatus | "none")}
                >
                  <SelectTrigger id="status" className="w-full">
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
                  <SelectTrigger id="clear" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CLEAR_OPTIONS.map((opt) => (
                      <SelectItem
                        key={opt.label}
                        value={opt.minutes === null ? "none" : String(opt.minutes)}
                      >
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </div>
            <Field>
              <FieldLabel htmlFor="statusMessage">Status message</FieldLabel>
              <Input
                id="statusMessage"
                placeholder="What's happening?"
                maxLength={140}
                disabled={!hasStatus}
                value={statusMessage}
                onChange={(e) => setStatusMessage(e.target.value)}
              />
            </Field>
          </FieldGroup>
        </section>

        <section className="rounded-lg border bg-card p-5 shadow-xs">
          <h2 className="text-sm font-medium">Details</h2>
          <FieldGroup className="mt-3">
            <Field>
              <FieldLabel htmlFor="name">Name</FieldLabel>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="jobTitle">Job title</FieldLabel>
                <Input
                  id="jobTitle"
                  placeholder="Product Designer"
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="pronouns">Pronouns</FieldLabel>
                <Input
                  id="pronouns"
                  placeholder="she/her"
                  value={pronouns}
                  onChange={(e) => setPronouns(e.target.value)}
                />
              </Field>
            </div>
            <Field>
              <FieldLabel htmlFor="location">Location</FieldLabel>
              <Input
                id="location"
                placeholder="Bengaluru, IN"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="bio">Bio</FieldLabel>
              <Textarea
                id="bio"
                rows={3}
                placeholder="A sentence or two about you."
                maxLength={500}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
              />
            </Field>
          </FieldGroup>
        </section>

        <div className="flex justify-end">
          <Button onClick={save} disabled={update.isPending}>
            {update.isPending && <Spinner data-icon="inline-start" />}
            Save changes
          </Button>
        </div>
      </div>
    </div>
  );
}
