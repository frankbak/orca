// A wait made from inside the run its bot's last wait started, for the same chat and the same CI and
// conflict rules: what that wait heard, and what the run woke on, is already heard. Only the chat's
// current turn counts when it is the one that took the run's prompt, and only when the earlier wait
// has followed without a break since before the run. Anything else hears it all. Both waits are
// compared as saved, so a subject saved as a ref matches its own ref.
import type { Automation } from '../../shared/automations/automation-definition'
import type { ReadonlyAutomationRun } from '../../shared/automations/history/automation-run'
import type { AgentJournalSnapshot } from '../../shared/agent-session/journal/agent-session-journal-types'
import type { AgentSessionSendResult } from '../../shared/agent-session/agent-session-wire'
import {
  isRunningAgentJournalTurn,
  readAgentJournalTurn
} from '../../shared/agent-session/lifecycle/records/agent-session-turn-record'
import { onceClaimedRun } from '../../shared/automation-once'
import {
  continuedHeard,
  followsPrState,
  ranWhileFollowing,
  sameFollows,
  sameRecipient
} from '../../shared/automation-wait-heard'
import { automationRunOperationId } from './launch/automation-run-operation'
import { resolveChatAutomationRun } from './observation/automation-chat-run-observation'
import { getStructuredAgentSessionHost } from '../native-chat/agent-session-wire/host/structured-agent-session-registry'
import type { OrcaRuntimeService } from '../runtime/orca-runtime'

/** The chat reads that find a run's prompt and whether the turn that took it is running now. */
export type AutomationRunChatReads = {
  automationRun: (
    sessionId: string,
    messageId: string,
    inputIds: readonly string[]
  ) => Promise<AgentJournalSnapshot>
  queuedSendAnswer: (sessionId: string, messageId: string) => Promise<AgentSessionSendResult | null>
  /** The turn is the chat's newest, still running: the one any request from the chat now is from. */
  isCurrentTurn: (sessionId: string, turnItemId: string) => Promise<boolean>
}

/** The wait as it is saved: its rules and recipient as this host keeps them (subjects as refs where
 *  the cloud takes them), the form its earlier waits were saved in. */
export type SavedWait = Pick<Automation, 'bot' | 'on' | 'once'> & { enabled?: boolean }

/** The chat's current turn took the prompt: an accepted send that opened it or was steered into it. */
async function currentTurnTook(
  chat: AutomationRunChatReads,
  sessionId: string,
  messageId: string
): Promise<boolean> {
  const [snapshot, queued] = await Promise.all([
    chat.automationRun(sessionId, messageId, [messageId]),
    chat.queuedSendAnswer(sessionId, messageId)
  ])
  const { submission, turnItem } = resolveChatAutomationRun(snapshot, messageId, '', queued)
  if (!submission || submission.dispatchState !== 'accepted') {
    return false
  }
  if (turnItem && !isRunningAgentJournalTurn(turnItem.body)) {
    return false
  }
  const took = turnItem?.itemId ?? submission.answeredInTurn?.turnItemId
  return took !== undefined && (await chat.isCurrentTurn(sessionId, took))
}

/** What a wait made now in `callerSessionId` has already heard, when that chat's current turn is
 *  the run its bot's last wait on the pull request started, for the same chat; empty otherwise. */
export async function heardFromCallerTurn(
  deps: {
    automations: readonly Automation[]
    runs: (automationIds: readonly string[]) => Map<string, readonly ReadonlyAutomationRun[]>
    chat: AutomationRunChatReads
  },
  callerSessionId: string | undefined,
  wait: SavedWait
): Promise<string[]> {
  // A wait for a new conversation, or a paused one, tells someone who never heard it.
  if (
    !callerSessionId ||
    !wait.once ||
    wait.enabled === false ||
    wait.bot?.runsIn !== 'chat' ||
    !followsPrState(wait)
  ) {
    return []
  }
  const donors = deps.automations.filter(
    (entry) =>
      entry.once && entry.enabled && sameRecipient(entry.bot, wait.bot) && sameFollows(entry, wait)
  )
  if (donors.length === 0) {
    return []
  }
  const runs = deps.runs(donors.map((donor) => donor.id))
  const ran = donors
    .flatMap((donor) => {
      const run = onceClaimedRun(runs.get(donor.id) ?? [])
      // A run from before a pause or move may have heard state the cloud has since forgotten.
      return run && ranWhileFollowing(donor, run.createdAt) ? [{ donor, run }] : []
    })
    .sort((a, b) => b.run.createdAt - a.run.createdAt)
  try {
    for (const { donor, run } of ran) {
      const messageId = automationRunOperationId(run, 'run-message')
      if (await currentTurnTook(deps.chat, callerSessionId, messageId)) {
        return continuedHeard(donor, run.event)
      }
    }
  } catch (error) {
    // An unreadable chat must not stop the wait being made; it hears everything, as before.
    console.warn('[automations] could not read the calling chat for a re-made wait:', error)
  }
  return []
}

/** heardFromCallerTurn on this host's automations and chats; a chat host that can't open hears
 *  nothing, so the wait wakes as it always did. */
export async function heardFromCaller(
  runtime: Pick<
    OrcaRuntimeService,
    | 'ensureStructuredAgentSessionHost'
    | 'listAutomationsForScope'
    | 'listAutomationRunsByAutomation'
  >,
  callerSessionId: string | undefined,
  wait: SavedWait
): Promise<string[]> {
  if (!callerSessionId || !wait.once || wait.bot?.runsIn !== 'chat' || !followsPrState(wait)) {
    return []
  }
  await runtime.ensureStructuredAgentSessionHost().catch(() => undefined)
  const chat = getStructuredAgentSessionHost()
  if (!chat) {
    return []
  }
  return await heardFromCallerTurn(
    {
      automations: runtime.listAutomationsForScope().automations,
      runs: (ids) => runtime.listAutomationRunsByAutomation(ids),
      chat: {
        automationRun: chat.automationRun,
        queuedSendAnswer: chat.queuedSendAnswer,
        isCurrentTurn: async (sessionId, turnItemId) => {
          const reads = await chat.journalReads(sessionId)
          const [running, took] = await Promise.all([
            reads.runningTurn({ root: true }),
            reads.canonicalItemId(turnItemId).then((itemId) => reads.item(itemId))
          ])
          const turn = readAgentJournalTurn(took?.body)
          return running !== null && turn?.turnId === running.turnId
        }
      }
    },
    callerSessionId,
    wait
  )
}
