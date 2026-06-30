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
      className={cn("group -ml-2 mb-4 self-start text-muted-foreground hover:bg-transparent", className)}
      onClick={() => router.history.back()}
    >
      <ArrowLeft
        data-icon="inline-start"
        className="transition-transform duration-200 group-hover:-translate-x-0.5"
      />
      {label}
    </Button>
  );
}
