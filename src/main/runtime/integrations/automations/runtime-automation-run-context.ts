import type { AutomationDestination } from '../../../../shared/automations/ownership/automation-owner-precondition'
import type { RuntimeRepoSelector } from '../../workspaces/catalog/runtime-repo-selector'
import type { ExecutionHostId } from '../../../../shared/execution-host/execution-host'
import type { Worktree } from '../../../../shared/worktree/types'
import type {
  AutomationCreateInput,
  AutomationUpdateInput,
  AutomationWorkspaceMode
} from '../../../../shared/automations/automation-definition'
import type { Repo } from '../../../../shared/repository/repo-types'
import type { SavedWait } from '../../../automations/automation-wait-continuation'

export function assertAutomationRunContextMatchesTarget(
  runContext:
    | RuntimeAutomationCreateInput['runContext']
    | RuntimeAutomationUpdateInput['runContext'],
  repo: Repo | null
): void {
  if (!runContext || !repo) {
    return
  }
  if (runContext.repoId !== repo.id || runContext.path !== repo.path) {
    throw new Error('Automation project does not match its run context.')
  }
}

export type RuntimeAutomationTargetResolvers = {
  showRepo: (selector: RuntimeRepoSelector) => Promise<Repo>
  showManagedWorktree: (
    selector: string,
    hostId?: ExecutionHostId
  ) => Promise<Pick<Worktree, 'id' | 'repoId' | 'path' | 'hostId'>>
}

export type RuntimeAutomationCreateInput = Omit<
  AutomationCreateInput,
  'projectId' | 'workspaceId' | 'workspaceMode' | 'timezone'
> & {
  repo?: string
  workspace?: string
  workspaceMode?: AutomationWorkspaceMode
  timezone?: string
  destination?: AutomationDestination
  /** Set by this host's create request, never a client: what the wait already heard, read from the
   *  rules and recipient it is about to be saved with. */
  heardOnSave?: (wait: SavedWait) => Promise<string[]>
}

/** The wait's `once` as saved, with what it already heard. */
export async function onceAsSaved(
  input: Pick<RuntimeAutomationCreateInput, 'enabled' | 'heardOnSave'>,
  once: NonNullable<RuntimeAutomationCreateInput['once']>,
  saved: Pick<SavedWait, 'bot' | 'on'>
): Promise<NonNullable<RuntimeAutomationCreateInput['once']>> {
  const heard = (await input.heardOnSave?.({ ...saved, once, enabled: input.enabled })) ?? []
  return heard.length > 0 ? { ...once, heard } : once
}

export type RuntimeAutomationUpdateInput = Omit<
  AutomationUpdateInput,
  'projectId' | 'workspaceId'
> & {
  repo?: string
  workspace?: string
}

export type RuntimeAutomationTargetInput = Pick<
  RuntimeAutomationCreateInput,
  'repo' | 'workspace' | 'workspaceMode' | 'runContext'
>
