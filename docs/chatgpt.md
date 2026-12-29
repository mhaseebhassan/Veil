# Provider adapters

Reload existing tabs after installing or updating. Only the top frames on
chatgpt.com, gemini.google.com and claude.ai receive the content script.
The panel can query the provider, current route, editor and latest visible
assistant text. Each document has a random ID to distinguish reloads.

Insertion requires exactly one visible empty editor. The script uses a native
editing command and compares visible text with the masked preview. A failed
comparison can leave a draft. Inspect the site before retrying.

Markup varies by deployment and language. Use manual copy and paste when a
selector stops matching. The site sees inserted previews immediately.

Veil recognizes the newer ChatGPT composer and its primary Send button, and
Gemini's text editor and reply sections marked with `data-test-id`. It uses
the reply body when available so controls such as Copy reply stay out of
restored text. The browser fixtures cover these signed-in page layouts.

Auto requests require the same visible document and route. After insertion,
Veil waits up to 1.2 seconds for a single enabled send control, rechecking the
editor. It clicks once and never retries. A click does not confirm delivery.
An in-page watch ID distinguishes the preceding response from new snapshots.
Attachments, tools and website settings are outside these checks.
