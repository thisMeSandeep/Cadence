import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Sparkles, Check, Copy } from 'lucide-react'
import { ApiError } from '../../lib/api'
import { useAIStatus } from './use-ai-status'
import { Button } from '../../components/ui/button'
import { Spinner } from '../../components/ui/spinner'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../components/ui/card'

// Shared shell for the one-click AI digests (standup / sprint summary): a card with
// a generate button that renders the returned text plus a copy action. The text is
// a suggestion to paste elsewhere — nothing is persisted. Hidden when AI is off.
export function DigestPanel({
  title,
  description,
  action,
  request,
}: {
  title: string
  description: string
  action: string
  request: () => Promise<string>
}) {
  const { configured } = useAIStatus()
  const [copied, setCopied] = useState(false)
  const generate = useMutation({
    mutationFn: request,
    onError: (e) => toast.error(e instanceof ApiError ? e.message : 'Could not generate'),
  })

  if (!configured) return null

  const text = generate.data

  async function copy() {
    if (!text) return
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.error('Could not copy to clipboard')
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Sparkles className="size-4 text-primary" />
          {title}
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div>
          <Button onClick={() => generate.mutate()} disabled={generate.isPending}>
            {generate.isPending ? <Spinner data-icon="inline-start" /> : <Sparkles data-icon="inline-start" />}
            {text ? 'Regenerate' : action}
          </Button>
        </div>
        {text && (
          <div className="rounded-md border bg-muted/40">
            <div className="flex items-center justify-end border-b px-2 py-1.5">
              <Button variant="ghost" size="sm" className="h-7 px-2 text-muted-foreground" onClick={copy}>
                {copied ? <Check data-icon="inline-start" /> : <Copy data-icon="inline-start" />}
                {copied ? 'Copied' : 'Copy'}
              </Button>
            </div>
            <pre className="overflow-x-auto whitespace-pre-wrap px-4 py-3 font-sans text-sm leading-relaxed">
              {text}
            </pre>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
