<div align="center">

<img src="https://raw.githubusercontent.com/maxzhang666/OpsGitTrees/main/assets/icon.svg" alt="OpsGitTrees icon" width="80" height="80">

<h1>OpsGitTrees</h1>
<h3>File Tree and Path Navigation for GitHub</h3>

<p>Browse repository directories, find file paths, and pick up where you left off.</p>

<p>
  <a href="https://github.com/maxzhang666/OpsGitTrees/blob/main/package.json"><img src="https://img.shields.io/github/package-json/v/maxzhang666/OpsGitTrees?label=version&amp;color=blue" alt="Version"></a>
  <a href="https://github.com/maxzhang666/OpsGitTrees"><img src="https://img.shields.io/badge/site-github.com-24292f?logo=github&amp;logoColor=white" alt="Site: github.com"></a>
  <a href="https://scriptcat.org/"><img src="https://img.shields.io/badge/userscript-ScriptCat-0ea5e9" alt="Userscript: ScriptCat"></a>
</p>

<p>
  <a href="https://github.com/maxzhang666/OpsGitTrees/blob/main/README.md">简体中文</a> | <strong>English</strong>
</p>

<p>
  <a href="https://raw.githubusercontent.com/maxzhang666/OpsGitTrees/main/dist/opsgittrees.user.js"><strong>Install the Script</strong></a> ·
  <a href="https://github.com/maxzhang666/OpsGitTrees/blob/main/README.en.md#quick-start">Quick Start</a> ·
  <a href="https://github.com/maxzhang666/OpsGitTrees/blob/main/README.en.md#features">Features</a> ·
  <a href="https://github.com/maxzhang666/OpsGitTrees/blob/main/README.en.md#faq">FAQ</a> ·
  <a href="https://github.com/maxzhang666/OpsGitTrees/issues">Report an Issue</a>
</p>

</div>

**OpsGitTrees handles file navigation; GitHub displays the code.** Add an independent file tree to GitHub repository pages. It proactively preloads the directory index by default, not file contents, and does not add a separate code editor.

## Features

### Browse and Find

- **Directory tree navigation**: Expand and collapse directories, then open files on GitHub's native file pages. Ctrl / Cmd-click and middle-click retain their usual link behavior.
- **File name and path search**: Find file names or paths in the repository directory index with case-insensitive matching. Results appear as a filtered tree and are not limited to expanded directories. Search does not cover code contents.
- **Locate the current file**: Highlight the current file and automatically expand its path. Use **Locate current file** to return to it.

### Reading Position

- **Remember where you left off**: Save expanded directories and the tree's scroll position separately for each repository and branch.
- **Follow in-page navigation**: Update the repository, branch, and current file as you navigate within GitHub.

### Interface Settings

- **Adjustable sidebar**: Collapse the sidebar, drag to resize it, and keep your settings. Choose left or right docking in Settings or use the footer button to switch sides quickly. The collapse and side-switch buttons sit at opposite footer edges and mirror when docked on the right. The expanded sidebar reserves page space rather than covering code, and leaves GitHub's native file tree intact.
- **File icon themes**: Choose Default icons, Material Icon Theme, or Atom Material Icons. Icons reflect file types and directory names; your selection is saved globally and synced across tabs.
- **Language and appearance**: Support Simplified Chinese and English. Follow the browser language by default, or choose a language manually. The light or dark theme follows GitHub's page.

### Repository Access

- **Optional GitHub authentication**: Browse public repositories anonymously, sign in with GitHub or use a read-only PAT. Save both credentials and switch manually.

## Preview

![OpsGitTrees file tree navigation](https://raw.githubusercontent.com/maxzhang666/OpsGitTrees/main/assets/screenshots/overview.webp)

Browse directories, filter file paths, and locate the file you are currently reading.

<details>
<summary>More screenshots: sidebar settings and Token management</summary>

**Sidebar settings** — Change the language, keyboard shortcuts, and file icon theme.

<img src="https://raw.githubusercontent.com/maxzhang666/OpsGitTrees/main/assets/screenshots/settings.webp" alt="OpsGitTrees sidebar settings" width="320">

**Token management** — Sign in with GitHub or configure a read-only PAT, then check repository access separately. The screenshot shows the earlier PAT interface.

<img src="https://raw.githubusercontent.com/maxzhang666/OpsGitTrees/main/assets/screenshots/token-management.webp" alt="OpsGitTrees Token management dialog" width="640">

</details>

## Installation

1. Install and enable the [ScriptCat](https://scriptcat.org/) browser extension.
2. Click [Install the script](https://raw.githubusercontent.com/maxzhang666/OpsGitTrees/main/dist/opsgittrees.user.js) and follow your userscript manager's installation prompts. If the browser only displays the script as text, copy its full contents, create a new script in ScriptCat, and save it.
3. Open or refresh a GitHub repository's root, directory, or file page to see the navigation sidebar, docked on the left by default. Choose the right side in Settings or use the footer button to switch sides quickly.
4. If prompted, allow `api.github.com` to load the directory index, `github.com` for GitHub sign-in, and `cdn.jsdelivr.net` for colored icon themes.

No Token is required to get started with public repositories. The script supports `github.com`; self-hosted GitHub Enterprise instances and other code hosting platforms are not currently supported.

## Quick Start

- **Browse files**: Click a directory to expand or collapse it, or a file to open it on GitHub. Ctrl / Cmd-click or middle-click opens a file in a new tab.
- **Find a path**: Enter a file name or part of a path, such as `package.json` or `src/`, in the search box at the top. Clear the query to return to the previous directory browsing state.
- **Return to the current file**: Click **Locate current file** to clear the search and expand the current file's path.
- **Adjust the sidebar**: Choose left or right docking in Settings, or use the footer side-switch button. The collapse button sits at the outer edge and the side-switch button next to page content; they mirror when docked on the right. The reopen rail and resize edge follow the selected side.
- **Change the language**: Go to **Settings → Language** and choose **Follow browser / 简体中文 / English**. No refresh is needed. General settings, including language, sync across tabs using the same userscript manager instance.
- **Change file icons**: Go to **Settings → File icon theme** and choose Default icons, Material Icon Theme, or Atom Material Icons. Your selection is saved globally and synced across tabs; the page reloads automatically after saving to apply the new theme.
- **Manage the directory cache**: View the cache entry count and manually clear the directory cache in **Settings**. Reading positions, general settings, Tokens, and icon themes are preserved.

### Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `Alt+Shift+O` | Expand or collapse the sidebar |
| `Alt+Shift+F` | Open the sidebar and focus the file search box |

Shortcuts are enabled by default and can be disabled in the sidebar settings. They do not trigger while you are typing in an input or editable area.

## Token Setup and Privacy

Public repositories work anonymously by default. Open **Settings → GitHub API authentication → Manage Token…** in the sidebar to sign in with GitHub or use a fine-grained personal access token (PAT). No OpsGitTrees account is needed.

1. **Sign in with GitHub** requests public access by default. To include private repositories, check **Access private repositories** before signing in.
2. Keep the dialog open. Click the short code to copy it, paste it at [github.com/login/device](https://github.com/login/device), check the app, account and permissions, then approve. Only enter a code you just requested yourself. Never share it. Closing the dialog stops polling.
3. Return to the dialog to see the API account and select **Check current repository**. Switching between authorized repositories does not require another login. Organizations may require approval or SSO.

> **Private repository access via OAuth requires `repo`, which includes your existing write permissions.** OpsGitTrees only reads the repository tree. For strictly read-only credentials, use a fine-grained PAT instead.
>
> **The PAT field shares the GitHub page DOM. Page scripts may read a PAT you enter or one filled in from storage. Password masking and Shadow DOM are not security boundaries.** OAuth access and refresh tokens are never filled in. Manager backups or sync may include both credentials.

One OAuth login and one PAT can be saved separately. A successful sign-in or PAT save activates that method. You can also switch manually. **All repository API requests, including public ones, use only the active method. Failures never switch credentials automatically.** Removing the active method returns to anonymous access. The API account can differ from your GitHub website account.

<details>
<summary>Create and configure a fine-grained Token (read-only)</summary>

1. Open GitHub's [fine-grained Token creation page](https://github.com/settings/personal-access-tokens/new).
2. Set a name and expiration date. For **Resource owner**, select the personal account or organization that owns the target repository.
3. Under **Repository access**, choose **Only select repositories** and select the repositories you need to read.
4. Under **Permissions → Repository permissions**, set **Contents** and **Metadata** to **Read-only**. Leave all other permissions set to **No access**. Write access, Pull requests permissions, and organization administration permissions are not needed.
5. Click **Generate token** and copy it. Treat it like a password and never share it.
6. Return to the current GitHub page and open **Settings → GitHub API authentication → Manage Token…** in the sidebar. Paste the Token and click **Verify & save**. You can also open the dialog from the userscript manager's **OpsGitTrees: Manage Token…** menu item.
7. After saving, click **Check current repository** to confirm read access. The identity check performed when saving does not, by itself, confirm access to the current repository.

Organization repositories may require administrator approval or SSO authorization. A fine-grained Token can target only one resource owner at a time.

</details>

### Credentials and Network Requests

**This project has no server or backend.** The Token is sent directly from your browser to GitHub's official API.

- **Local storage**: The userscript manager saves credentials in GM storage, not in the page's `localStorage` or cookies. The dialog fills in your saved PAT even when OAuth is active, without switching methods. The PAT is masked by default. Use the eye button to show or hide it.
- **Destination**: Device authorization and on-demand renewal connect directly to `github.com` over HTTPS. Refresh tokens are used only for renewal. Identity and repository API requests send the access token or PAT to `api.github.com` over HTTPS in the `Authorization` header.
- **Clearing and revoking**: **Disconnect OAuth** and **Clear PAT** remove the respective local credentials. They **do not revoke access on GitHub**. To revoke it, visit [GitHub's OAuth application settings](https://github.com/settings/applications) or [Token settings](https://github.com/settings/personal-access-tokens).
- **Backups and sync**: Your userscript manager's backup or sync features may include the saved Token, depending on the manager and your configuration. These features are outside this script's control. Review those settings if you want to keep the Token on this device only.
- **Theme CDN**: The two colored icon themes are downloaded separately from jsDelivr on demand, verified, and cached. Only when a colored theme is selected and no matching cache is available does the script anonymously request a version-pinned theme JSON file. It sends no Token or repository-related application parameters to the CDN. The CDN can see network connection information and the requested theme. The main script checks the content length and SHA-256 digest and does not execute remote JavaScript.

## FAQ

<details>
<summary>Why doesn't the sidebar appear after installation?</summary>

Check that both the script and your userscript manager are enabled, then refresh a GitHub repository's root, directory, or file page. If the sidebar is simply collapsed, click **FILES** on its current side or use the **OpsGitTrees: Open file navigation** script menu item. The file tree is not shown outside code browsing pages.

</details>

<details>
<summary>Does a missing search result mean the file does not exist?</summary>

Not necessarily. Large repositories, network failures, or GitHub API rate limits can leave the index incomplete. Check the sidebar status first. Paths that have already loaded remain available; if a **Continue loading** button appears, follow the status message to resume. **An incomplete index can produce incomplete search results.** Search matches only file names and paths, not code contents.

</details>

<details>
<summary>Why can I open a private repository on GitHub, but the script says access is denied?</summary>

Signing in on the website does not replace API authorization. Check the active method and account. For OAuth, select **Access private repositories** before signing in. For PATs, check the resource owner, repository selection and read permissions. Check expiration, organization approval and SSO status, then use **Check current repository**.

</details>

<details>
<summary>Why is Token input unavailable in this execution context?</summary>

Reinstall the complete script provided by this project, keep its content / DOM isolation configuration, and refresh GitHub. Do not remove the isolation declarations.

</details>

<details>
<summary>What if a colored icon theme fails to load?</summary>

Default icons are always bundled. They are used while a colored theme loads or if loading fails, without changing your saved selection or interrupting file navigation. Check that your userscript manager allows connections to `cdn.jsdelivr.net`. Switch themes or reload the page to try again.

</details>

## Status and Compatibility

The project is still at an early stage. Some interactions have been verified in a real ScriptCat environment. The complete save / clear flow with a valid Token, authorization against real private repositories, and other browser and userscript manager combinations have not yet been fully tested. Comprehensive compatibility is not guaranteed.

## Roadmap

- [ ] Switch branches from the sidebar
- [x] Move the sidebar to the left or right
- [x] Switch file icon themes
- [ ] Recently visited files
- [ ] Pinned files / lightweight bookmarks
- [ ] More complete keyboard navigation
- [ ] Open in online VS Code
- [ ] Enhanced pull request navigation
- [x] GitHub sign-in (OAuth Device Flow)

## Feedback and Contributions

Report bugs or suggest features through [GitHub Issues](https://github.com/maxzhang666/OpsGitTrees/issues). Include the script version, browser and userscript manager versions, steps to reproduce, and any relevant screenshots or error messages.

Fixes and improvements via [Pull Request](https://github.com/maxzhang666/OpsGitTrees/pulls) are welcome.
