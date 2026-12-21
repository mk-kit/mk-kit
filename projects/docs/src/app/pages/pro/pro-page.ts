import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MkBadge, MkButton, MkCard, MkThemeService } from '@mk-kit/ui';

interface ProWidget {
  name: string;
  status: 'available' | 'building' | 'planned';
  blurb: string;
  entry?: string;
}

const WIDGETS: ProWidget[] = [
  {
    name: 'Dashboard grid',
    status: 'available',
    entry: '@mk-kit/pro/dashboard-grid',
    blurb:
      'Drag, resize and rearrange widgets on a 12-column grid. Per-breakpoint layouts persisted as JSON, static tiles others flow around, keyboard move/resize with screen-reader announcements, RTL, SSR-safe.',
  },
  {
    name: 'Resource scheduler',
    status: 'available',
    entry: '@mk-kit/pro/scheduler',
    blurb: 'Resources as rows — rooms, people, machines. Day / week / month timeline, drag bookings in time and across resources, resize, recurring events (RFC 5545 rules, exceptions, .ics import/export), working hours with optional enforcement, conflict rules, keyboard editing with announcements, RTL.',
  },
  {
    name: 'Admin Starter',
    status: 'planned',
    blurb: 'A finished admin: auth & 2FA, dashboard, CRUD list / detail / form on mk-dynamic-form, users & roles, settings, billing, notifications, audit log. Source code, mock API and tests.',
  },
  { name: 'Gantt', status: 'available', entry: '@mk-kit/pro/gantt', blurb: 'Phases and tasks as a tree, milestones, four dependency types with lag, critical path, auto-schedule cascade, drag / resize / progress, day / week / month zoom, keyboard editing.' },
  { name: 'Export pack', status: 'available', entry: '@mk-kit/pro/export', blurb: 'Zero-dependency XLSX (typed cells, styles, multiple sheets, frozen header, auto-filter) and PDF (tables with repeated headers, wrapped text, charts as images, embedded TrueType fonts) writers, one-call table export, big exports in a worker, and a ready-made export button. CSV and print stay free.' },
  { name: 'Form builder', status: 'available', entry: '@mk-kit/pro/form-builder', blurb: 'Drag-and-drop designer that emits the free mk-dynamic-form schema: field palette, nested groups and lists, properties and validators, a visual editor for show/hide conditions, undo/redo, JSON tab, live preview, issue checks.' },
  { name: 'Data grid Pro', status: 'available', entry: '@mk-kit/pro/data-grid', blurb: 'Excel-like editing on top of mk-table: drag-select ranges with live stats, copy / paste as TSV, fill handle with series detection, aggregation footer and group subtotals, master-detail rows, column virtualisation for wide grids, full keyboard model.' },
  { name: 'Pivot grid', status: 'available', entry: '@mk-kit/pro/pivot-grid', blurb: 'Pivot any dataset by rows × columns with sum / count / avg / min / max / distinct and show-as %, subtotals and grand totals, collapse, sort, drill-down to the source rows, and a drag-and-drop field chooser. 50k rows in about 130 ms.' },
];

const STATUS_LABEL: Record<ProWidget['status'], string> = {
  available: 'Available',
  building: 'In progress',
  planned: 'Planned',
};

/**
 * mk-kit Pro — what it is, what's in it, how licensing works. Static until
 * `@mk-kit/pro` is on npm; then the dashboard-grid screenshot becomes a live
 * (watermarked) demo.
 */
@Component({
  selector: 'docs-pro-page',
  imports: [RouterLink, MkBadge, MkButton, MkCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="docs-page docs-container pro">
      <p class="pro-eyebrow">mk-kit Pro</p>
      <h1>The widgets that take weeks, finished.</h1>
      <p class="docs-lead">
        Everything in <strong>&#64;mk-kit/ui</strong> is MIT and stays that way.
        <strong>&#64;mk-kit/pro</strong> adds the vendor-class widgets every paid
        Angular suite charges for — dashboard grids, schedulers, Gantt, exports —
        and a finished admin starter, built with the same signals-first,
        accessible, themable conventions. One-time price, perpetual use.
      </p>
      <p class="pro-actions">
        <a mkButton href="/#pricing">See pricing</a>
        <a mkButton variant="outline" routerLink="/pro" fragment="license">How licensing works</a>
      </p>

      <h2 id="grid">Dashboard grid <mk-badge tone="success" size="sm">available</mk-badge></h2>
      <p>
        <code class="docs-inline">&lt;mk-dashboard-grid&gt;</code> turns any set of
        components into a rearrangeable dashboard: drag by the grip, resize from
        the corner, or focus a tile and use the arrow keys. Layouts are plain
        JSON per breakpoint — store them wherever you keep user preferences.
        Static tiles stay put and the others flow around them. Phones collapse
        to one column automatically.
      </p>
      <figure class="pro-figure">
        <img
          [src]="theme.isDark() ? '/pro-dashboard-grid-dark.png' : '/pro-dashboard-grid.png'"
          width="1200"
          height="425"
          alt="The mk-kit Pro dashboard grid: five draggable widgets — revenue, orders, a traffic sparkline, notes and a pinned static tile — with an “unlicensed” badge in the corner."
          loading="lazy"
        />
        <figcaption>The demo app in the Pro repository. The live, watermarked demo lands here as soon as the package is on npm.</figcaption>
      </figure>
      <pre class="pro-code"><code>{{ gridCode }}</code></pre>

      <h2 id="scheduler">Resource scheduler <mk-badge tone="success" size="sm">available</mk-badge></h2>
      <p>
        <code class="docs-inline">&lt;mk-scheduler&gt;</code> is the booking
        board: rooms, people or machines as rows, time across. Drag a booking
        later, earlier or onto another resource; resize either end; click an
        empty slot to create. Working hours shade the timeline and can reject
        drops outside them; overlaps can be allowed, reported or refused.
        Keyboard does everything the mouse does, with screen-reader
        announcements. Like the free calendar it never mutates your data — it
        emits the proposed change and your app decides.
      </p>
      <figure class="pro-figure">
        <img
          [src]="theme.isDark() ? '/pro-scheduler-dark.png' : '/pro-scheduler.png'"
          width="1200"
          height="425"
          alt="The mk-kit Pro scheduler in day view: doctors and rooms as rows, bookings as coloured bars, hatched working-hours shading, a red now-line."
          loading="lazy"
        />
        <figcaption>Day view with working-hours shading, a pinned team meeting, a disabled row and a multi-day maintenance block.</figcaption>
      </figure>
      <pre class="pro-code"><code>{{ schedulerCode }}</code></pre>

      <h2 id="gantt">Gantt <mk-badge tone="success" size="sm">available</mk-badge></h2>
      <p>
        <code class="docs-inline">&lt;mk-gantt&gt;</code> plans a project: a task
        table on the left (collapsible phases, dates, progress), the timeline on
        the right with summary brackets, milestone diamonds and dependency
        arrows. Drag a task, resize it, or drag its progress handle; with
        <code class="docs-inline">autoSchedule</code> the successors move with it
        and the change you receive lists the cascade. The critical path is
        computed for you (finish-to-start, start-to-start, finish-to-finish,
        start-to-finish, with lag) and highlighted on request. Zoom by day,
        week or month; everything is keyboard-operable and announced.
      </p>
      <figure class="pro-figure">
        <img
          [src]="theme.isDark() ? '/pro-gantt-dark.png' : '/pro-gantt.png'"
          width="1200"
          height="614"
          alt="The mk-kit Pro Gantt: a task table with Discovery, Design and Build phases beside a day-zoom timeline with bars, a milestone, dependency arrows and the critical path in red."
          loading="lazy"
        />
        <figcaption>Day zoom with the critical path highlighted; a milestone (diamond) and phase summaries (brackets).</figcaption>
      </figure>
      <pre class="pro-code"><code>{{ ganttCode }}</code></pre>

      <h2 id="export">Export pack <mk-badge tone="success" size="sm">available</mk-badge></h2>
      <p>
        Real <strong>.xlsx</strong> and <strong>.pdf</strong> files without a
        single dependency: the ZIP, the OOXML and the PDF objects are written by
        the package itself. Give it your <code class="docs-inline">mk-table</code>
        columns and rows and get typed cells, currency and date formats, a bold
        frozen header, auto-filter and multiple sheets — or a paginated PDF
        with repeated table headers, wrapped text, page numbers and your charts
        rasterised in. Embed a TrueType font and Polish, Czech or Greek text
        renders correctly. Exports above a few thousand rows run in a Web
        Worker so the UI never freezes.
      </p>
      <figure class="pro-figure">
        <img
          [src]="theme.isDark() ? '/pro-export-dark.png' : '/pro-export.png'"
          width="1248"
          height="640"
          alt="The mk-kit Pro export demo: an orders table with an export split button offering CSV, XLSX and PDF, and a bar chart that ends up in the PDF report."
          loading="lazy"
        />
        <figcaption>The export button on a table; the same data goes to CSV (free), XLSX or a PDF report with the chart.</figcaption>
      </figure>
      <pre class="pro-code"><code>{{ exportCode }}</code></pre>

      <h2 id="form-builder">Form builder <mk-badge tone="success" size="sm">available</mk-badge></h2>
      <p>
        <code class="docs-inline">&lt;mk-form-builder&gt;</code> is the design
        surface for the free
        <a routerLink="/components/dynamic-form">dynamic form</a>: pick fields
        from the palette, arrange them (including groups and repeatable lists),
        set labels, defaults, validators and show/hide conditions in a
        properties panel, undo anything, edit the JSON directly, and preview
        the real form. What it emits is a plain
        <code class="docs-inline">MkDynamicSchema</code> — store it, ship it
        from your API, render it with <code class="docs-inline">mk-dynamic-form</code>.
        Let admins build their own intake forms without a deploy.
      </p>
      <figure class="pro-figure">
        <img
          [src]="theme.isDark() ? '/pro-form-builder-dark.png' : '/pro-form-builder.png'"
          width="1232"
          height="721"
          alt="The mk-kit Pro form builder: a field palette on the left, the customer form on the canvas with a selected “Full name” field, and its properties and validation on the right."
          loading="lazy"
        />
        <figcaption>Design tab: palette, canvas with live field previews, properties for the selected field.</figcaption>
      </figure>
      <pre class="pro-code"><code>{{ formBuilderCode }}</code></pre>

      <h2 id="pivot">Pivot grid <mk-badge tone="success" size="sm">available</mk-badge></h2>
      <p>
        <code class="docs-inline">&lt;mk-pivot-grid&gt;</code> turns raw rows into a
        report: choose row and column fields (dates bucket by year / quarter /
        month / week / day), pick aggregates and "show as % of row / column /
        total", get subtotals, grand totals, collapsible groups, sortable value
        columns and drill-down to the underlying rows on click. The field
        chooser lets users rearrange the pivot themselves. The engine is pure
        TypeScript and pivots 50 000 rows in about 130 ms; the result exports
        straight into the export pack.
      </p>
      <figure class="pro-figure">
        <img
          [src]="theme.isDark() ? '/pro-pivot-grid-dark.png' : '/pro-pivot-grid.png'"
          [attr.width]="1200"
          alt="The mk-kit Pro pivot grid: sales by region and country in rows, years and quarters in columns, revenue and margin values with subtotals and grand totals."
          loading="lazy"
        />
        <figcaption>Regions › countries by years › quarters, two value columns, subtotals and grand totals.</figcaption>
      </figure>
      <pre class="pro-code"><code>{{ pivotCode }}</code></pre>

      <h2 id="data-grid">Data grid Pro <mk-badge tone="success" size="sm">available</mk-badge></h2>
      <p>
        <code class="docs-inline">&lt;mk-data-grid&gt;</code> wraps the free
        <code class="docs-inline">mk-table</code> — same columns, templates, sorting,
        selection and inline editing — and adds what finance and ops teams expect from
        a spreadsheet: drag or Shift-select a range and read its count / sum / average
        in the footer, copy it as TSV, paste a block from Excel (parsed per column,
        multi-row paste extends down), drag the fill handle to continue a series,
        aggregate any column, group rows with subtotals, expand a row into a detail
        template, and scroll 60+ columns smoothly thanks to column virtualisation.
        Every change arrives as a change set — the grid never mutates your rows.
      </p>
      <figure class="pro-figure">
        <img
          [src]="theme.isDark() ? '/pro-data-grid-dark.png' : '/pro-data-grid.png'"
          [attr.width]="1200"
          alt="The mk-kit Pro data grid: a wide finance table with a selected range highlighted, a fill handle, and a footer showing count, sum and average of the selection."
          loading="lazy"
        />
        <figcaption>A selected range with its quick stats, aggregation footer and group subtotals.</figcaption>
      </figure>
      <pre class="pro-code"><code>{{ dataGridCode }}</code></pre>

      <h2 id="whats-inside">What's in Pro</h2>
      <div class="pro-grid">
        @for (w of widgets; track w.name) {
          <mk-card variant="outlined" class="pro-widget">
            <div class="pro-widget__head">
              <h3>{{ w.name }}</h3>
              <mk-badge [tone]="w.status === 'available' ? 'success' : w.status === 'building' ? 'primary' : 'neutral'" size="sm">
                {{ statusLabel[w.status] }}
              </mk-badge>
            </div>
            <p>{{ w.blurb }}</p>
            @if (w.entry) {
              <code class="docs-inline">{{ w.entry }}</code>
            }
          </mk-card>
        }
      </div>
      <p>
        Seven widgets are shipping — plus recurrence, an i18n token and test harnesses — and the Admin Starter is feature-complete; it ships to buyers once
        the free library has enough users to justify four weeks of work. Tell us
        what you need through the
        <a href="/#pricing">waitlist</a> — that list decides the order.
      </p>

      <h2 id="license">How licensing works</h2>
      <ul>
        <li>
          <strong>Public on npm, commercial licence.</strong>
          <code class="docs-inline">npm install &#64;mk-kit/pro</code> just works — the
          code is there to read. Using it requires a licence key
          (<code class="docs-inline">LICENSE.md</code> in the package).
        </li>
        <li>
          <strong>Offline, nothing phones home.</strong> Register the key once with
          <code class="docs-inline">provideMkProLicense('mkpro_…')</code>. It's a signed
          token verified against a public key in the package — no network
          calls, works in CI, on-prem and air-gapped.
        </li>
        <li>
          <strong>Evaluate for free, forever.</strong> Without a key every widget
          works and shows a small “unlicensed” badge. Nothing breaks in
          production because of a licence hiccup.
        </li>
        <li>
          <strong>Perpetual, with a year of updates.</strong> A key covers every
          release published before its <em>updates-until</em> date. Renewing
          extends the window; not renewing keeps what you have.
        </li>
        <li>
          <strong>Per developer, unlimited apps and users.</strong> Seats count
          the people who write code against the Pro APIs — not end users,
          servers or environments.
        </li>
      </ul>
      <pre class="pro-code"><code>{{ licenseCode }}</code></pre>

      <h2 id="faq">Questions people ask</h2>
      <dl class="pro-faq">
        <dt>Does Pro change anything in the free library?</dt>
        <dd>No. Pro widgets are separate entry points the free library never imports. Nothing is being moved behind the paywall.</dd>
        <dt>Which Angular versions?</dt>
        <dd>Same as the core: Angular 22, standalone, signals, zoneless-ready, SSR-safe. Pro peer-depends on <code class="docs-inline">&#64;mk-kit/ui</code>.</dd>
        <dt>Can I buy for a team by invoice?</dt>
        <dd>Yes — the Team tier covers five seats; larger teams get an invoice and an enterprise agreement. Use “Talk to us” on the pricing section.</dd>
        <dt>What about support?</dt>
        <dd>Bugs are bugs — report them on GitHub like for the core. Priority support and LTS are part of the enterprise tier.</dd>
      </dl>
      <p class="pro-actions">
        <a mkButton href="/#pricing">Pricing &amp; waitlist</a>
        <a mkButton variant="outline" routerLink="/pro/key">Already licensed? Get your key</a>
        <a mkButton variant="ghost" routerLink="/components/dynamic-form">See the free dynamic form →</a>
      </p>
    </div>
  `,
  styles: [
    `
      .pro-eyebrow {
        margin: 0 0 var(--mk-space-2);
        font-size: var(--mk-font-size-sm);
        font-weight: var(--mk-font-weight-semibold);
        letter-spacing: 0.06em;
        text-transform: uppercase;
        color: var(--mk-primary-subtle-text);
      }
      .pro-actions {
        display: flex;
        flex-wrap: wrap;
        gap: var(--mk-space-2);
        margin: var(--mk-space-5) 0;
      }
      .pro h2 {
        display: flex;
        align-items: center;
        gap: var(--mk-space-3);
      }
      .pro-figure {
        margin: var(--mk-space-4) 0;
      }
      .pro-figure img {
        display: block;
        width: 100%;
        height: auto;
        border: 1px solid var(--mk-border);
        border-radius: var(--mk-radius-lg);
        background: var(--mk-bg);
      }
      .pro-figure figcaption {
        margin-top: var(--mk-space-2);
        font-size: var(--mk-font-size-sm);
        color: var(--mk-text-muted);
      }
      .pro-code {
        margin: var(--mk-space-3) 0 var(--mk-space-6);
        padding: var(--mk-space-4) var(--mk-space-5);
        background: var(--mk-code-bg);
        border: 1px solid var(--mk-border);
        border-radius: var(--mk-radius-lg);
        color: var(--mk-text);
        font-family: var(--mk-font-mono);
        font-size: var(--mk-font-size-sm);
        line-height: var(--mk-line-height-normal);
        overflow-x: auto;
        white-space: pre;
      }
      .pro-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
        gap: var(--mk-space-3);
        margin: var(--mk-space-4) 0;
      }
      .pro-widget {
        display: flex;
        flex-direction: column;
        gap: var(--mk-space-2);
      }
      .pro-widget__head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--mk-space-2);
      }
      .pro-widget h3 {
        margin: 0;
        font-size: var(--mk-font-size-md);
      }
      .pro-widget p {
        margin: 0;
        font-size: var(--mk-font-size-sm);
      }
      .pro-faq dt {
        font-weight: var(--mk-font-weight-semibold);
        margin-top: var(--mk-space-4);
      }
      .pro-faq dd {
        margin: var(--mk-space-1) 0 0;
        color: var(--mk-text-muted);
        line-height: var(--mk-line-height-relaxed);
      }
    `,
  ],
})
export class ProPage {
  protected readonly theme = inject(MkThemeService);
  protected readonly widgets = WIDGETS;
  protected readonly statusLabel = STATUS_LABEL;

  protected readonly gridCode = `import { MkDashboardGrid, MkDashboardWidget, MkGridLayouts } from '@mk-kit/pro/dashboard-grid';

layouts = signal<MkGridLayouts>({
  lg: [
    { id: 'revenue', x: 0, y: 0, w: 3, h: 2 },
    { id: 'orders',  x: 3, y: 0, w: 3, h: 2 },
    { id: 'traffic', x: 6, y: 0, w: 6, h: 3, minW: 3 },
    { id: 'pinned',  x: 0, y: 2, w: 6, h: 1, static: true },
  ],
});

<mk-dashboard-grid [cols]="12" [rowHeight]="72" [(layouts)]="layouts" (layoutChange)="save($event)">
  <mk-dashboard-widget id="revenue" title="Revenue"><mk-stat-card … /></mk-dashboard-widget>
  <mk-dashboard-widget id="orders"  title="Orders"><mk-stat-card … /></mk-dashboard-widget>
  <mk-dashboard-widget id="traffic" title="Traffic"><mk-line-chart … /></mk-dashboard-widget>
  <mk-dashboard-widget id="pinned"  title="Pinned">Others flow around me.</mk-dashboard-widget>
</mk-dashboard-grid>`;

  protected readonly schedulerCode = `import { MkScheduler, MkSchedulerEventEdit } from '@mk-kit/pro/scheduler';

resources = [
  { id: 'kim', title: 'Dr Kim', group: 'Doctors', availability: [{ days: [1, 2, 3, 4, 5], from: '09:00', to: '17:00' }] },
  { id: 'r1',  title: 'Room 1', group: 'Rooms' },
];

<mk-scheduler
  [resources]="resources"
  [events]="bookings()"
  [(view)]="view"
  [(date)]="date"
  editable
  [allowOverlap]="false"
  enforceAvailability
  (eventChange)="apply($event)"
  (slotClick)="create($event)"
/>

apply(e: MkSchedulerEventEdit) {
  // e.event is the original object; e.resourceId / e.start / e.end the proposal; e.conflicts what it overlaps
  this.bookings.update((all) => all.map((b) => (b.id === e.event.id ? { ...b, resourceId: e.resourceId, start: e.start, end: e.end } : b)));
}`;

  protected readonly ganttCode = `import { MkGantt, MkGanttChange } from '@mk-kit/pro/gantt';

tasks = [
  { id: 'design',  title: 'Design', start: d('2026-09-09'), end: d('2026-09-23') },
  { id: 'wire',    title: 'Wireframes', parentId: 'design', start: d('2026-09-09'), end: d('2026-09-15'), progress: 60 },
  { id: 'visual',  title: 'Visual design', parentId: 'design', start: d('2026-09-14'), end: d('2026-09-21'), progress: 20 },
  { id: 'beta',    title: 'Beta', start: d('2026-10-15'), end: d('2026-10-15'), milestone: true },
];
dependencies = [{ from: 'wire', to: 'visual' }, { from: 'visual', to: 'beta', type: 'FS', lag: 2 * 1440 }];

<mk-gantt [tasks]="tasks" [dependencies]="dependencies" [(zoom)]="zoom" editable criticalPath autoSchedule (taskChange)="apply($event)" />

apply(c: MkGanttChange) {
  // c.task / c.start / c.end / c.progress — and c.cascade[] for successors auto-schedule pushed
}`;

  protected readonly exportCode = `import { MkExportButton, mkExportTable, mkExportXlsx, mkExportPdf } from '@mk-kit/pro/export';

<!-- one button, three formats, wired to the table -->
<mk-table #orders [columns]="columns" [data]="rows()" selectable />
<mk-export-button [table]="orders" filename="orders" [formats]="['csv', 'xlsx', 'pdf']" />

// or build the files yourself
mkExportXlsx({ sheets: [{ name: 'Orders', columns: [
  { key: 'id', header: '#', format: 'integer' },
  { key: 'customer', header: 'Customer', width: 28 },
  { key: 'total', header: 'Total', format: 'currency', currency: 'EUR' },
  { key: 'placed', header: 'Placed', format: 'date' },
], rows, freezeHeader: true, autoFilter: true }] }, 'orders.xlsx');

mkExportPdf({ title: 'Monthly report', page: { size: 'A4', orientation: 'landscape' }, pageNumbers: true,
  sections: [{ type: 'table', columns, rows }, { type: 'image', element: chartSvg }] }, 'report.pdf');`;

  protected readonly formBuilderCode = `import { MkFormBuilder } from '@mk-kit/pro/form-builder';
import { MkDynamicForm, MkDynamicSchema } from '@mk-kit/ui/dynamic-form';

schema = signal<MkDynamicSchema>({ columns: 2, fields: [] });

<!-- admins design… -->
<mk-form-builder [(schema)]="schema" (schemaChange)="save($event)" />

<!-- …users fill in -->
<mk-dynamic-form [schema]="schema()" [(value)]="answers" (formSubmit)="submit($event)" />`;

  protected readonly pivotCode = `import { MkPivotGrid, MkPivotFieldChooser, MkPivotConfig } from '@mk-kit/pro/pivot-grid';

config = signal<MkPivotConfig>({
  rows: [{ key: 'region' }, { key: 'country' }],
  columns: [{ key: 'date', bucket: 'year' }, { key: 'date', bucket: 'quarter' }],
  values: [
    { key: 'revenue', aggregate: 'sum', format: (n) => n.toLocaleString('en', { style: 'currency', currency: 'EUR' }) },
    { key: 'margin', aggregate: 'avg', showAs: 'percentOfRow' },
  ],
});

<mk-pivot-field-chooser [fields]="fields" [data]="sales" [(config)]="config" />
<mk-pivot-grid [data]="sales" [(config)]="config" showTotals="all" expandable stickyHeaders [height]="480" (cellClick)="drill($event)" />`;

  protected readonly dataGridCode = `import { MkDataGrid, MkGridChangeSet } from '@mk-kit/pro/data-grid';

<mk-data-grid
  [columns]="columns"        // MkTableColumn + aggregate: 'sum' | 'avg' | … , parse for pasted text
  [data]="rows()"
  [groupBy]="'region'" subtotals aggregates
  virtualizeColumns
  (rangeChange)="stats.set($event.summary)"
  (pasteChange)="apply($event)" (fillChange)="apply($event)" (clearChange)="apply($event)"
/>

apply(change: MkGridChangeSet) {
  // change.changes: [{ row, key, before, after }] — apply, validate, or reject
}`;

  protected readonly licenseCode = `// main.ts — once per app
import { provideMkProLicense } from '@mk-kit/pro/license';

bootstrapApplication(App, {
  providers: [provideMkProLicense('mkpro_eyJ2IjoxLCJvcmciOi…')],
});`;
}
