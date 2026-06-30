import { useRouter } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

import { Button } from "../ui/button";
import { cn } from "../../lib/utils";

type BackButtonProps = {
  label?: string;
  className?: string;
};

export function BackButton({ label = "Back", className }: BackButtonProps) {
  const router = useRouter();
  return (
    <Button
      variant="ghost"
      size="sm"
      className={cn("-ml-2 mb-4 text-muted-foreground", className)}
      onClick={() => router.history.back()}
    >
      <ArrowLeft data-icon="inline-start" />
      {label}
    </Button>
  );
}
