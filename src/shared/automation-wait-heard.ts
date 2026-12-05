// A pull request's CI and conflict state a re-made wait's chat already heard, so the wait it makes
// doesn't wake on it again. Orca Cloud tells a newly made wait the pull request's current state,
// under the key the earlier wait got it with. Its keys repeat for new state only once nothing follows
// the pull request, so only state heard by a wait that has followed it without a break is carried.
import type { Automation } from './automations/automation-definition'
import type { AutomationBotTarget } from './automation-bot-target'
import type { AutomationRunEvent } from './automation-event-triggers'
import { PR_STATE_EVENT_KINDS } from './automation-github-triggers'

const HEARD_KINDS: readonly string[] = [...PR_STATE_EVENT_KINDS, 'ci_failed']
// The newest, in the order they were heard; one evicted past this can wake a wait again.
const MAX_HEARD = 50

type PrStateEvent = Pick<AutomationRunEvent, 'source' | 'event' | 'key' | 'subject' | 'text'>

export function isPrStateEvent(event: Pick<AutomationRunEvent, 'source' | 'event'>): boolean {
  return event.source === 'github' && HEARD_KINDS.includes(event.event)
}

/** It follows some pull request's CI or conflict state. */
export function followsPrState(automation: Pick<Automation, 'on'>): boolean {
  return prStateFollows(automation).size > 0
}

/** Each CI or conflict rule it follows, as its kind and subject as saved. */
function prStateFollows(automation: Pick<Automation, 'on'>): Set<string> {
  return new Set(
    (automation.on ?? []).flatMap((rule) =>
      isPrStateEvent(rule) && 'subject' in rule && rule.subject
        ? [`${rule.event} ${rule.subject.toLowerCase()}`]
        : []
    )
  )
}

/** The same CI and conflict rules on the same pull requests, both as saved. */
export function sameFollows(a: Pick<Automation, 'on'>, b: Pick<Automation, 'on'>): boolean {
  const before = prStateFollows(a)
  const after = prStateFollows(b)
  return before.size === after.size && [...after].every((follow) => before.has(follow))
}

/** The chat its runs go to and whom they act for, so a chat that heard state is the one its wait
 *  tells. Where results post doesn't change what that chat's agent was told. */
function recipientOf(bot: AutomationBotTarget | undefined): string {
  if (!bot) {
    return ''
  }
  return JSON.stringify([
    bot.botId,
    bot.runsIn,
    bot.chat?.sessionId ?? '',
    bot.chat?.toConversation ?? false,
    bot.home ?? ''
  ])
}

export function sameRecipient(
  a: AutomationBotTarget | undefined,
  b: AutomationBotTarget | undefined
): boolean {
  return recipientOf(a) === recipientOf(b)
}

/** An edit that starts it following anew: made a wait, resumed after a pause, moved to another chat
 *  or person, or onto other CI or conflict rules. What it heard before no longer holds. */
export function breaksFollow(
  current: Pick<Automation, 'enabled' | 'bot' | 'on' | 'once'>,
  next: Pick<Automation, 'enabled' | 'bot' | 'on' | 'once'>
): boolean {
  return (
    (!current.once && next.once !== undefined) ||
    (current.enabled === false && next.enabled) ||
    !sameRecipient(current.bot, next.bot) ||
    !sameFollows(current, next)
  )
}

/** A run made at `ranAt` started while it followed its pull requests without a break: any time
 *  since it was made, or after the edit that last started it anew. One in that edit's millisecond
 *  may be from before it, so it doesn't count. */
export function ranWhileFollowing(
  automation: Pick<Automation, 'once' | 'createdAt'>,
  ranAt: number
): boolean {
  const since = automation.once?.since
  return since === undefined ? ranAt >= automation.createdAt : ranAt > since
}

/** What the event told: its kind, pull request and key, and for ci_finished the result its text
 *  ends with, so a key the cloud reuses for another result never matches. */
function heardOf(event: PrStateEvent): string {
  const result =
    event.event === 'ci_finished' ? (/\[result=(\w+)\]\s*$/.exec(event.text ?? '')?.[1] ?? '') : ''
  return [event.event, event.subject?.toLowerCase() ?? '', event.key, result].join(' ')
}

/** What a wait made from a run's own turn, following what the wait that ran it follows, has
 *  already heard: what that wait had heard, and the run's event when one of its CI or conflict
 *  rules took it. */
export function continuedHeard(
  ran: Pick<Automation, 'on' | 'once'>,
  event: (PrStateEvent & Pick<AutomationRunEvent, 'triggerId'>) | undefined
): string[] {
  const carried = ran.once?.heard ?? []
  const rule = event && ran.on?.find((entry) => entry.id === event.triggerId)
  if (!event || !rule || !isPrStateEvent(rule) || !isPrStateEvent(event)) {
    return carried.slice(-MAX_HEARD)
  }
  const told = heardOf(event)
  return [...carried.filter((heard) => heard !== told), told].slice(-MAX_HEARD)
}

/** The event is pull request state the wait had already heard when it was made. */
export function alreadyHeard(automation: Pick<Automation, 'once'>, event: PrStateEvent): boolean {
  return isPrStateEvent(event) && (automation.once?.heard?.includes(heardOf(event)) ?? false)
}
