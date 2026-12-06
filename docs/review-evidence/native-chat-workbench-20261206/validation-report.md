# Current native chat workbench validation

Validated source: `a3d8fbef303cfac0242080f5e4add73f043a095d`, integrated official base `548602795279a9a6aa936be8352c1892079e0665`.

December 6, 2026. Windows x64, Electron **45.6.1**, fixed renderer viewport **1600 x 1000**. All windows remained hidden with `ORCA_BACKGROUND_LAUNCH=1`. Fresh HOME, APPDATA, LOCALAPPDATA and userData directories isolated every test from the installed application. Native chat used the repository's deterministic Claude protocol stub through the real runtime/session path. Shells were real PowerShell/PTY processes; browser guests loaded a local HTTP fixture. No existing user conversations, credentials or production logs appear in the images.

## Results

- **14/14 current Electron interaction/risk groups passed**: original-view toggle; multiple chats from one project; cancel/outside drag; actual sidebar Agent-row drag; CLI catalog; independent real shell input/cwd and retained PTY/DOM across resizing/switching; native chat sends/history and Working/Done/Idle status; 10 panels (8 chats + 2 terminals), preset preservation, maximize/restore and reload; Close with native Stop-agent confirmation; Remove preserving source session/draft; Settings unsaved-template Cancel/Discard guard; unavailable-reference Close/Exit protection; both older integration risks below.
- `corepack pnpm check:changed --base=548602795279a9a6aa936be8352c1892079e0665 --maxWorkers=2 --timeout=15`: **44/44 checks, 202.6s**, 70 changed feature files. The first run was 43/44 because an existing New Home Chat lazy-menu test timed out; that file then passed 6/6 in isolation and the complete unchanged gate passed. No assertions, test timeouts or CI policy were modified.
- Main, preload and renderer rebuilt in E2E mode before integration validation. Production renderer restored afterwards: **31.51s**, production seams clean (1,684 JS files / 67 symbols), boot graph 64 chunks / 8,326.9 KB.
- No product source changes were needed in this validation round. The feature branch remains at the validated commit. Images and this report live on a separate evidence branch in the contributor fork.

## Older risk 4815652630: lost browser body anchor

Created a real browser guest beside a real terminal in one workspace, then projected the terminal into the workbench. The hidden group/body remained sized. A real `browser.fullScreenshot` request acquired the main process paint lease: during that lease overlay/body matched **484 x 940** and the guest was **484 x 898**. Resizing the test viewport updated the retained geometry. Returning to the workspace preserved the guest WebContents ID and document UUID. Hidden browser chrome remained inert and could not acquire DOM focus.

A disposable-DOM negative control hid the geometry wrapper and observed a zero-width body; restoring it restored geometry. This validates the retained group tree in the current Electron application, without claiming real mobile/SSH or extension-side-panel integration coverage.

## Older risk 4815652633: mounting every saved terminal

Seeded six unbound saved terminal tabs in Project C; the workbench referenced only the first while the active workspace stayed Project B. Shut down this test app and its test daemon, then cold launched through current session hydration. Four observations over approximately nine seconds found one mounted manager/host/PTY and five unmounted tabs with no PTY bindings. The actual runtime `terminal.list` returned **one live terminal**, correctly owned by Project C's first tab. Explicitly selecting the second terminal mounted it while preserving the already-live first host.

The seeded records went through the real shutdown checkpoint and subsequent hydration. PTY creation and the terminal process list were not mocked.

## Limits and anomaly retained in the evidence

This is Windows integration coverage. Real SSH/mobile, macOS/Linux, paid-provider authentication, visible-window/native-focus behavior and comparative performance remain untested. CI execution and maintainer scope approval remain external requirements.

The hidden guest's full-page bitmap capture displayed repeated tiles. Those images are excluded from public visual proof; the browser test asserts actual paint-lease geometry and retention, not that screenshot interface's pixel correctness. Whole-application images use Playwright CDP renderer screenshots. The bitmap anomaly remains an unverified capture-path limitation, not a claimed fixed issue.

No installed app restart, deployment, original Agent-session input or CI/workflow change occurred. All three original Orca root processes remained present; one original child process exited during the interval, so unchanged child-process identity is not claimed.

## Reproduction

Use a disposable fixture profile and the source's `createElectronHomeIsolation`, `getE2ECompletedOnboardingProfile` and `closeElectronAppForE2E` helpers. Build E2E mode to expose `window.__store`; use real repo-add/session-create paths and the repository Claude protocol stub. Use exact host-qualified saved references. For the browser case, record group/body, overlay and webview bounds during an actual paint lease, plus WebContents/document identity before/after. For cold admission, persist six unbound terminal records, reference one, focus another project, stop only the test daemon, relaunch and inspect both renderer managers and runtime `terminal.list`. Do not use the installed user's profile or show test windows.
