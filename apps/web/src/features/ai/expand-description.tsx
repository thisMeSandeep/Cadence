import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Sparkles } from 'lucide-react'
import { ApiError, apiFetch } from '../../lib/api'
import { useAIStatus } from './use-ai-status'
import { Button } from '../../components/ui/button'
import { Spinner } from '../../components/ui/spinner'

// A small inline button that expands a terse description into actionable detail.
// It fills the field for review via `onExpanded` — it never saves; the existing
// blur-to-save flow handles persistence once the user is happy. Hidden entirely
// when AI is unconfigured.
export function ExpandDescriptionButton({
  title,
  description,
  onExpanded,
}: {
  title: string
  description: string
  onExpanded: (text: string) => void
}) {
  const { configured } = useAIStatus()
  const expand = useMutation({
    mutationFn: () =>
      apiFetch<{ description: string }>('/ai/expand-description', {
        method: 'POST',
        body: { title: title || undefined, description },
      }),
    onSuccess: ({ description }) => onExpanded(description),
    onError: (e) =>
      toast.error(e instanceof ApiError ? e.message : 'Could not expand the description'),
  })

  if (!configured) return null

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className="h-7 px-2 text-muted-foreground"
      onClick={() => expand.mutate()}
      disabled={!description.trim() || expand.isPending}
    >
      {expand.isPending ? <Spinner data-icon="inline-start" /> : <Sparkles data-icon="inline-start" />}
      Expand
    </Button>
  )
}
