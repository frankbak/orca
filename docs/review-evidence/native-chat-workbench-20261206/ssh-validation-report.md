# SSH remote workbench validation

Validated 2026-12-06 against PR source `a3d8fbef303cfac0242080f5e4add73f043a095d`.

The client ran on Windows x64 in hidden Electron 45.6.1 with isolated HOME/AppData/userData. It reached the existing Linux Orca 1.4.269 runtime through the user's already connected SSH tunnel. The runtime ID stayed unchanged before and after testing; no remote service update, provisioning, restart or shared-tunnel disconnect was performed.

## Results

**9/9 scenario groups passed:**

1. Current desktop source connects through the configured SSH tunnel.
2. A dedicated temporary remote folder workspace registers and appears in the desktop catalog.
3. Two remote terminal sessions and one isolated local Windows terminal are available.
4. All three terminals render together with exact execution-host identity.
5. Dragging the second remote terminal to a pane edge adds a split without replacing the other sessions.
6. Commands reach the real Linux remote shells, with correct working directories and distinct shell variables; input remains isolated between both remote sessions and the local Windows terminal. Host-owned terminal reads independently confirm the remote markers.
7. Exiting and reopening the workbench preserves the same PTYs, DOM terminal hosts, shell processes and variables.
8. Divider resizing and maximize/restore preserve the remote terminal hosts.
9. Reloading the isolated renderer restores the saved workbench and reconnects to the same remote shell PIDs and variables.

## Cleanup and preservation

Both test terminal sessions and the setup terminal were closed by their exact handles. The temporary remote project was removed from Orca's catalog; the original remote catalog still contains only its existing `/tmp` project. The setup command requested removal of its empty temporary directory. The `/tmp` terminal census is zero after cleanup, matching the baseline. Temporary copied connection credentials were removed from the isolated profile.

The original installed Orca root processes remain running. Product source and HEAD are unchanged. Production renderer was restored successfully in 26.98 seconds; production seams clean (1,684 JS / 67 symbols), boot graph 64 chunks / 8,326.9 KB. No deployment was performed.

## Scope and limits

This verifies a Windows desktop displaying Linux terminal sessions served by a managed Orca runtime through an existing SSH tunnel. It does not establish Linux or macOS desktop behavior, legacy SSH-relay compatibility, remote native-chat provider execution, new password/key login, full network outage/reconnect, server restart, mobile support or comparative performance.

Screenshots and raw logs are private because connecting the real runtime can mirror existing host content. No real-host screenshots, addresses, conversations or credentials are published. Only this sanitized report may be used as public validation evidence.

## Earlier attempts

Harness-only adjustments were needed: TypeScript fixture imports require the repository's tsx loader; runtime status uses the dedicated status API; a headless server needs an explicit workspace selector. The first mixed-workbench attempt selected remote rows by a client-side title that the authoritative host stream overwrote. Retesting with host-side rename plus exact tab-identity selectors passed. Product code was not changed and no assertions were weakened.
