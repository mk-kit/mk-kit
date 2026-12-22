import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MkButton, MkCopyToClipboard, MkIcon } from '@mk-kit/ui';

interface Client {
  name: string;
  /** What to do with the code below it. */
  how: string;
  code: string;
}

const SERVERS_JSON = `{
  "mcpServers": {
    "mk-kit": {
      "command": "npx",
      "args": ["-y", "@mk-kit/mcp"]
    }
  }
}`;

/**
 * Guide for `@mk-kit/mcp`, the MCP server over the generated API reference.
 * Tool names come from `projects/mcp/src/index.ts`, recipes from `scaffolds.ts`
 * next to it; `mcp-page.spec.ts` fails when a recipe is missing here.
 */
@Component({
  selector: 'docs-mcp-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, MkButton, MkCopyToClipboard, MkIcon],
  styles: `
    .mcp-code {
      position: relative;
      margin: var(--mk-space-3) 0 var(--mk-space-5);
    }
    .mcp-code pre {
      margin: 0;
      padding: var(--mk-space-4);
      background: var(--mk-surface-2);
      border: 1px solid var(--mk-border);
      border-radius: var(--mk-radius-md);
      overflow-x: auto;
      font-size: 0.875rem;
    }
    .mcp-code--copy pre {
      padding-inline-end: 7rem;
    }
    .mcp-code button {
      position: absolute;
      inset-block-start: var(--mk-space-2);
      inset-inline-end: var(--mk-space-2);
    }
    @media (max-width: 40rem) {
      /* No room beside the text: the button gets its own row. */
      .mcp-code--copy pre {
        padding-inline-end: var(--mk-space-4);
        padding-block-start: 3.5rem;
      }
    }
    .mcp-code--wrap pre {
      white-space: pre-wrap;
      overflow-wrap: anywhere;
    }
    .mcp-table {
      overflow-x: auto;
    }
    .mcp-shot {
      margin: var(--mk-space-5) 0;
    }
    .mcp-shot img {
      display: block;
      width: 100%;
      height: auto;
      border: 1px solid var(--mk-border);
      border-radius: var(--mk-radius-lg);
    }
    .mcp-shot figcaption {
      margin-block-start: var(--mk-space-2);
      color: var(--mk-text-muted);
      font-size: var(--mk-font-size-sm);
    }
  `,
  template: `
    <div class="docs-page docs-container">
      <h1>MCP server for AI assistants</h1>
      <p class="docs-lead">
        <code class="docs-inline">&#64;mk-kit/mcp</code> gives Claude Code, Cursor, Copilot and
        other AI assistants the exact API of every mk-kit component. The assistant looks up the
        inputs, types and import path instead of guessing them from memory.
      </p>
      <p>
        It is free, runs on your machine and needs no account or key. You need Node 20 or newer,
        and an Angular app with mk-kit in it:
        <a routerLink="/getting-started">add mk-kit first</a> if you have not yet.
      </p>

      <h2>Set it up in Claude Code</h2>
      <p>Run this in your project folder:</p>
      <div class="mcp-code mcp-code--copy">
        <pre tabindex="0"><code>{{ claudeCode }}</code></pre>
        <button mkButton size="sm" variant="outline" tone="neutral" [mkCopyToClipboard]="claudeCode" #copyMain="mkCopyToClipboard" aria-label="Copy the Claude Code command">
          <mk-icon [name]="copyMain.justCopied() ? 'check' : 'copy'" /> {{ copyMain.justCopied() ? 'Copied' : 'Copy' }}
        </button>
      </div>
      <p>
        That adds the server for you, in this project. Put
        <code class="docs-inline">--scope user</code> before
        <code class="docs-inline">mk-kit</code> to have it in all your projects. To check it, start
        Claude Code and type <code class="docs-inline">/mcp</code>: mk-kit should be listed as
        connected.
      </p>

      <h2>Set it up in another assistant</h2>
      <h3>Claude Code and Copilot for a team, Cursor, Claude Desktop</h3>
      <p>These share one format. Only the file differs:</p>
      <ul>
        <li>
          <strong>Claude Code, and Copilot in VS Code:</strong>
          <code class="docs-inline">.mcp.json</code> in the root of the repository. Commit it and
          the whole team has the server.
        </li>
        <li>
          <strong>Cursor:</strong> <code class="docs-inline">.cursor/mcp.json</code> in the project,
          or <code class="docs-inline">~/.cursor/mcp.json</code> for all projects.
        </li>
        <li>
          <strong>Claude Desktop:</strong>
          <code class="docs-inline">claude_desktop_config.json</code> (Settings → Developer → Edit
          Config). Restart the app afterwards.
        </li>
      </ul>
      <div class="mcp-code mcp-code--copy">
        <pre tabindex="0"><code>{{ serversJson }}</code></pre>
        <button mkButton size="sm" variant="outline" tone="neutral" [mkCopyToClipboard]="serversJson" #copyJson="mkCopyToClipboard" aria-label="Copy the JSON setup">
          <mk-icon [name]="copyJson.justCopied() ? 'check' : 'copy'" /> {{ copyJson.justCopied() ? 'Copied' : 'Copy' }}
        </button>
      </div>
      @for (client of clients; track client.name) {
        <h3>{{ client.name }}</h3>
        <p>{{ client.how }}</p>
        <div class="mcp-code mcp-code--copy">
          <pre tabindex="0"><code>{{ client.code }}</code></pre>
          <button mkButton size="sm" variant="outline" tone="neutral" [mkCopyToClipboard]="client.code" #copy="mkCopyToClipboard" [attr.aria-label]="'Copy the setup for ' + client.name">
            <mk-icon [name]="copy.justCopied() ? 'check' : 'copy'" /> {{ copy.justCopied() ? 'Copied' : 'Copy' }}
          </button>
        </div>
      }
      <p>
        Any other client that starts local MCP servers works too: the command is
        <code class="docs-inline">npx</code>, the arguments are
        <code class="docs-inline">-y &#64;mk-kit/mcp</code>.
      </p>

      <h2>Then ask for a screen</h2>
      <p>
        Say what you want to see, and tell the assistant to look the components up. This prompt was
        given once to Claude Code, in a new Angular app that already had mk-kit installed:
      </p>
      <div class="mcp-code mcp-code--wrap"><pre><code>{{ prompt }}</code></pre></div>
      <figure class="mcp-shot">
        <img src="/mcp-roastery.webp" width="1280" height="800" loading="lazy" alt="The admin of a coffee roastery in dark glass: a sidebar, four KPI cards, a revenue chart and a list of today's roasts with progress rings." />
        <figcaption>
          The result, with made-up data and no edits by hand. The session took six minutes and 44
          calls to the MCP server.
        </figcaption>
      </figure>

      <h2>What the assistant can look up</h2>
      <div class="mcp-table" tabindex="0" role="region" aria-label="Tools of the MCP server">
        <table class="docs-props">
          <thead>
            <tr><th>Tool</th><th>What it returns</th></tr>
          </thead>
          <tbody>
            @for (tool of tools; track tool.name) {
              <tr><td><code>{{ tool.name }}</code></td><td>{{ tool.what }}</td></tr>
            }
          </tbody>
        </table>
      </div>
      <p>
        For example, <code class="docs-inline">get_mk_kit_export</code> with
        <code class="docs-inline">mk-rating</code> answers with this (shortened):
      </p>
      <div class="mcp-code"><pre tabindex="0"><code>{{ answer }}</code></pre></div>
      <p>
        <code class="docs-inline">scaffold_mk_kit</code> knows five recipes:
        @for (recipe of recipes; track recipe; let last = $last) {
          <code class="docs-inline">{{ recipe }}</code>{{ last ? '.' : ', ' }}
        }
        The first one points to the <a routerLink="/crud">CRUD generator</a>.
      </p>

      <h2>Which version it describes</h2>
      <p>
        The reference is generated from the library sources on every release and ships inside the
        package. When it starts, the server also asks mk-kit.dev for a newer reference and uses it
        if there is one. If your app stays on an older mk-kit, pin the server to the same version
        and turn that check off, so the answers match your code:
      </p>
      <div class="mcp-code"><pre tabindex="0"><code>{{ pinned }}</code></pre></div>
      <p>
        The server only reads. It has no access to your code, and while running it downloads three files
        from mk-kit.dev.
      </p>

      <h2>Without MCP</h2>
      <p>
        The same reference is on this site as plain files. Give your assistant the address of
        <a href="/llms.txt" target="_blank" rel="noopener">llms.txt</a> (list of pages),
        <a href="/llms-full.txt" target="_blank" rel="noopener">llms-full.txt</a> (the whole API) or
        <a href="/api.json" target="_blank" rel="noopener">api.json</a>. For people there is the
        <a routerLink="/api">API reference</a>.
      </p>
      <p>
        The server is open source under MIT:
        <a href="https://github.com/mk-kit/mk-kit/tree/main/projects/mcp" target="_blank" rel="noopener">source on GitHub</a>,
        <a href="https://www.npmjs.com/package/@mk-kit/mcp" target="_blank" rel="noopener">package on npm</a>.
      </p>
    </div>
  `,
})
export class McpPage {
  protected readonly claudeCode = 'claude mcp add mk-kit -- npx -y @mk-kit/mcp';

  protected readonly serversJson = SERVERS_JSON;

  protected readonly clients: Client[] = [
    {
      name: 'Codex',
      how: 'Run this in a terminal:',
      code: 'codex mcp add mk-kit -- npx -y @mk-kit/mcp',
    },
    {
      name: 'Zed',
      how: 'Add this to settings.json:',
      code: `{
  "context_servers": {
    "mk-kit": {
      "command": "npx",
      "args": ["-y", "@mk-kit/mcp"]
    }
  }
}`,
    },
  ];

  protected readonly prompt =
    "Build the admin of a coffee roastery with mk-kit. Glass preset, dark, over a slow colourful background. A sidebar, KPI cards, a revenue chart, today's roasts with progress rings, and an orders table with search and status filters. It must look great on a phone too. Look every component up in the mk-kit MCP server before you use it, and make sure `npx ng build` passes.";

  protected readonly tools = [
    { name: 'search_mk_kit', what: 'Components, directives, services and helpers that match a name, a selector or a description such as "date range" or "csv export".' },
    { name: 'get_mk_kit_export', what: 'The full API of one of them: import path, selector, example, inputs with types and defaults, outputs, methods and the docs page.' },
    { name: 'list_mk_kit_exports', what: 'Everything in the library, or in one entry point or of one kind.' },
    { name: 'get_mk_kit_overview', what: 'What mk-kit is, how to install and set it up, and links to every docs page.' },
    { name: 'scaffold_mk_kit', what: 'Code to paste for a common pattern, written for your entity and its fields.' },
  ];

  protected readonly recipes = ['crud-schematic', 'table-page', 'dynamic-form', 'dialog', 'embed'];

  protected readonly answer = `### MkRating (component)

Selector: \`mk-rating\` · form control (ControlValueAccessor)
Docs: https://mk-kit.dev/components/sliders
Import: \`import { MkRating } from '@mk-kit/ui/forms';\`

<mk-rating [(value)]="score" [max]="5" />
<mk-rating [value]="4" readonly />

| Name              | Type      | Default | Description                            |
| ----------------- | --------- | ------- | -------------------------------------- |
| \`max\`             | \`number\`  | \`5\`     | Number of stars.                       |
| \`value\` (two-way) | \`number\`  | \`0\`     | Two-way rating value (0–max).          |
| \`readonly\`        | \`boolean\` | \`false\` | Read-only display (no interaction).    |
| …                 |           |         |                                        |`;

  protected readonly pinned = 'claude mcp add mk-kit -e MK_KIT_MCP_OFFLINE=1 -- npx -y @mk-kit/mcp@0.64.0';
}
