import { useRef } from "react";
import { toast } from "sonner";
import { Camera } from "lucide-react";
import { MAX_AVATAR_BYTES } from "@cadence/types";
import { ApiError } from "../../lib/api";
import { useUploadAvatar, type Profile } from "./queries";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "../../components/ui/avatar";
import { Button } from "../../components/ui/button";
import { Spinner } from "../../components/ui/spinner";
import { monogram } from "../../lib/accent";

export function AvatarUploader({ profile }: { profile: Profile }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const upload = useUploadAvatar();

  function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // allow re-picking the same file
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please choose an image file");
      return;
    }
    if (file.size > MAX_AVATAR_BYTES) {
      toast.error("Image is too large (max 2 MB)");
      return;
    }
    upload.mutate(file, {
      onSuccess: () => toast.success("Photo updated"),
      onError: (err) =>
        toast.error(
          err instanceof ApiError ? err.message : "Could not upload photo",
        ),
    });
  }

  return (
    <div className="flex items-center gap-4">
      <div className="relative">
        <Avatar className="size-20">
          {profile.image && <AvatarImage src={profile.image} alt="" />}
          <AvatarFallback className="text-xl">
            {monogram(profile.name)}
          </AvatarFallback>
        </Avatar>
        {upload.isPending && (
          <span className="absolute inset-0 flex items-center justify-center rounded-full bg-background/60">
            <Spinner />
          </span>
        )}
      </div>
      <div>
        <Button
          variant="outline"
          size="sm"
          type="button"
          disabled={upload.isPending}
          onClick={() => inputRef.current?.click()}
        >
          <Camera data-icon="inline-start" />
          Change photo
        </Button>
        <p className="mt-1.5 text-xs text-muted-foreground">JPG or PNG, up to 2 MB.</p>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={onPick}
        />
      </div>
    </div>
  );
}
