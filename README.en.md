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

- **Optional Token authentication**: Browse public repositories anonymously, or configure a Token to read repository directories within its authorized scope.

## Preview

![OpsGitTrees file tree navigation](https://raw.githubusercontent.com/maxzhang666/OpsGitTrees/main/assets/screenshots/overview.webp)

Browse directories, filter file paths, and locate the file you are currently reading.

<details>
<summary>More screenshots: sidebar settings and Token management</summary>

**Sidebar settings** — Change the language, keyboard shortcuts, and file icon theme.

<img src="https://raw.githubusercontent.com/maxzhang666/OpsGitTrees/main/assets/screenshots/settings.webp" alt="OpsGitTrees sidebar settings" width="320">

**Token management** — Configure a read-only credential and check the current repository's read access separately.

<img src="https://raw.githubusercontent.com/maxzhang666/OpsGitTrees/main/assets/screenshots/token-management.webp" alt="OpsGitTrees Token management dialog" width="640">

</details>

## Installation

1. Install and enable the [ScriptCat](https://scriptcat.org/) browser extension.
2. Click [Install the script](https://raw.githubusercontent.com/maxzhang666/OpsGitTrees/main/dist/opsgittrees.user.js) and follow your userscript manager's installation prompts. If the browser only displays the script as text, copy its full contents, create a new script in ScriptCat, and save it.
3. Open or refresh a GitHub repository's root, directory, or file page to see the navigation sidebar, docked on the left by default. Choose the right side in Settings or use the footer button to switch sides quickly.
4. If your userscript manager asks for cross-origin request permission, allow `api.github.com` to load the directory index. Colored icon themes also require `cdn.jsdelivr.net`.

No Token is required to get started with public repositories. The script supports `github.com`; self-hosted GitHub Enterprise instances and other code hosting platforms are not currently supported.

## Quick Start

- **Browse files**: Click a directory to expand or collapse it, or a file to open it on GitHub. Ctrl / Cmd-click or middle-click opens a file in a new tab.
- **Find a path**: Enter a file name or part of a path, such as `package.json` or `src/`, in the search box at the top. Clear the query to return to the previous directory browsing state.
- **Return to the current file**: Click **Locate current file** to clear the search and expand the current file's path.
- **Adjust the sidebar**: Choose left or right docking in Settings, or use the footer side-switch button. The collapse button sits at the outer edge and the side-switch button next to page content; they mirror when docked on the right. The reopen rail and resize edge follow the selected side.
- **Change the language**: Go to **Settings → Language** and choose **Follow browser / 简体中文 / English**. No refresh is needed. General settings, including language, sync across tabs using the same userscript manager instance.
- **Change file icons**: Go to **Settings → File icon theme** and choose Default icons, Material Icon Theme, or Atom Material Icons. Your selection is saved globally and synced across tabs.
- **Manage the directory cache**: View the cache entry count and manually clear the directory cache in **Settings**. Reading positions, general settings, Tokens, and icon themes are preserved.

### Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `Alt+Shift+O` | Expand or collapse the sidebar |
| `Alt+Shift+F` | Open the sidebar and focus the file search box |

Shortcuts are enabled by default and can be disabled in the sidebar settings. They do not trigger while you are typing in an input or editable area.

## Token Setup and Privacy

No Token is required to get started with public repositories. To read private repositories or use the authenticated GitHub API request quota, configure a fine-grained personal access token (PAT).

Requests are anonymous when no Token is saved. **Once a Token is verified and saved, all GitHub API requests use it, including requests for public repositories.** No additional switch is needed. The API account may differ from the account signed in on GitHub's website.

> **Security: The dialog shares the DOM with the GitHub page, so page scripts may read a Token you enter or one filled in from storage. Password masking and Shadow DOM are not security boundaries.** Grant only read access to the repositories you need and set an appropriate expiration date.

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

- **Local storage**: The raw Token value is saved through the userscript manager's GM storage API, not in the GitHub page's `localStorage` or cookies. The in-page configuration dialog automatically fills in the saved Token, masked by default. Use the eye button on the right side of the input to show or hide it.
- **Destination**: This script sends the Token to `api.github.com` over HTTPS in the `Authorization` header, only when verifying identity or making repository API requests.
- **Clearing and revoking**: **Clear local Token** removes the local credential and invalidates private caches; it **does not revoke the Token on GitHub**. To revoke it, visit [GitHub's Token settings](https://github.com/settings/personal-access-tokens).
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

The script reads directories through the GitHub API; being signed in on the website does not replace API authorization. Check the Token's resource owner, repository scope, expiration, read-only permissions, and organization approval or SSO status. Use **Check current repository** to confirm access.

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
- [x] Switch file icon themes
- [ ] Recently visited files
- [ ] Pinned files / lightweight bookmarks
- [ ] More complete keyboard navigation
- [ ] Open in online VS Code
- [ ] Enhanced pull request navigation
- [ ] GitHub connection authorization
- [ ] Full-text code search / indexing
- [ ] Standalone code reader
- [ ] Multi-tab workspace
- [ ] Enhanced commit history and blame
- [ ] More themes and animations
- [ ] AI code explanations and summaries
- [ ] Other platforms, such as GitLab and Gitee

## Feedback and Contributions

Report bugs or suggest features through [GitHub Issues](https://github.com/maxzhang666/OpsGitTrees/issues). Include the script version, browser and userscript manager versions, steps to reproduce, and any relevant screenshots or error messages.

Fixes and improvements via [Pull Request](https://github.com/maxzhang666/OpsGitTrees/pulls) are welcome.
