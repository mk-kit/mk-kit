import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import {
  MkBadge,
  MkButton,
  MkCard,
  MkIcon,
} from '@mk-kit/ui';

interface Feature {
  icon: string;
  title: string;
  body: string;
}

@Component({
  selector: 'docs-introduction-page',
  imports: [MkButton, MkCard, MkBadge, MkIcon, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="docs-page docs-container">
      <header class="intro-hero">
        <mk-badge tone="primary" variant="soft">Angular 22 · signals · WCAG 2.1 AA</mk-badge>
        <h1 class="intro-hero__title">
          The admin UI kit that <span class="intro-accent">themes itself</span>.
        </h1>
        <p class="docs-lead">
          <strong>mk-kit</strong> is a themable, accessible Angular&nbsp;22 component
          library for dashboards and admin panels. Every pixel is controlled by CSS
          variables, light &amp; dark ship out of the box, and everything is built on
          signals with zero runtime dependencies beyond Angular.
        </p>
        <div class="intro-hero__cta">
          <button mkButton tone="primary" size="lg" (click)="go('/getting-started')">
            Get started
          </button>
          <button mkButton variant="outline" tone="neutral" size="lg" (click)="go('/components/buttons')">
            Browse components
          </button>
        </div>
      </header>

      <section class="intro-features">
        @for (f of features; track f.title) {
          <mk-card variant="outlined" class="intro-feature">
            <div class="intro-feature__icon" aria-hidden="true"><mk-icon [name]="f.icon" size="lg" /></div>
            <h3 class="intro-feature__title">{{ f.title }}</h3>
            <p class="intro-feature__body">{{ f.body }}</p>
          </mk-card>
        }
      </section>

      <h2>Why mk-kit</h2>
      <p>
        Think of it as Angular Material, re-imagined for admin tooling: leaner, fully
        re-themable by editing a handful of <code class="docs-inline">--mk-*</code>
        custom properties, and shipped as modern standalone components you import à la
        carte. No <code class="docs-inline">NgModule</code>s, no Zone gymnastics — just
        <code class="docs-inline">input()</code>, <code class="docs-inline">model()</code>
        and <code class="docs-inline">output()</code>. Every entry point is
        tree-shakeable, so you ship only what you import — the
        <a routerLink="/cost">bundle cost page</a> shows the measured size of
        every component.
      </p>

      <h2>What's inside</h2>
      <p>
        140+ standalone components, directives and services, organised into nine
        component groups:
      </p>
      <ul class="intro-inventory">
        @for (group of inventory; track group.title) {
          <li class="intro-inventory__row">
            <span class="intro-inventory__name">{{ group.title }}</span>
            <span class="intro-inventory__desc">{{ group.blurb }}</span>
          </li>
        }
      </ul>
      <p>
        <button
          mkButton
          variant="outline"
          tone="neutral"
          (click)="go('/components-index')"
        >
          Browse the full component index →
        </button>
      </p>

      <h2>Accessibility, by default</h2>
      <p>
        Every component targets <strong>WCAG&nbsp;2.1&nbsp;AA</strong>: semantic roles,
        complete <code class="docs-inline">aria-*</code> wiring, roving tabindex for
        composite widgets, focus trapping for overlays, live-region announcements, and
        contrast that holds up in both themes. Information is never conveyed by color
        alone. The <a routerLink="/accessibility">accessibility statement</a> lists
        what is verified automatically and the known gaps.
      </p>

      <div class="intro-footcta">
        <button mkButton tone="primary" (click)="go('/getting-started')">
          Install &amp; set up →
        </button>
      </div>
    </div>
  `,
  styles: [
    `
      .intro-hero {
        padding: var(--mk-space-8) 0 var(--mk-space-10);
        border-bottom: 1px solid var(--mk-border);
        margin-bottom: var(--mk-space-8);
      }
      .intro-hero__title {
        font-size: clamp(2rem, 5vw, 3rem);
        line-height: var(--mk-line-height-tight);
        letter-spacing: var(--mk-letter-spacing-tight);
        font-weight: var(--mk-font-weight-bold);
        margin: var(--mk-space-4) 0 var(--mk-space-4);
      }
      .intro-accent {
        color: var(--mk-primary-subtle-text);
      }
      .intro-hero__cta {
        display: flex;
        flex-wrap: wrap;
        gap: var(--mk-space-3);
        margin-top: var(--mk-space-6);
      }
      .intro-features {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
        gap: var(--mk-space-4);
        margin: var(--mk-space-2) 0 var(--mk-space-6);
      }
      .intro-feature {
        height: 100%;
      }
      .intro-feature__icon {
        font-size: 1.75rem;
        margin-bottom: var(--mk-space-2);
      }
      .intro-feature__title {
        font-size: var(--mk-font-size-lg);
        font-weight: var(--mk-font-weight-semibold);
        margin: 0 0 var(--mk-space-1);
      }
      .intro-feature__body {
        margin: 0;
        color: var(--mk-text-muted);
        font-size: var(--mk-font-size-md);
        line-height: var(--mk-line-height-normal);
      }
      .intro-inventory {
        list-style: none;
        margin: var(--mk-space-4) 0;
        padding: 0;
        border: 1px solid var(--mk-border);
        border-radius: var(--mk-radius-lg);
        overflow: hidden;
      }
      .intro-inventory__row {
        display: grid;
        grid-template-columns: minmax(160px, 220px) 1fr;
        gap: var(--mk-space-4);
        padding: var(--mk-space-3) var(--mk-space-4);
      }
      .intro-inventory__row + .intro-inventory__row {
        border-top: 1px solid var(--mk-border-subtle, var(--mk-border));
      }
      .intro-inventory__name {
        font-weight: var(--mk-font-weight-semibold);
      }
      .intro-inventory__desc {
        color: var(--mk-text-muted);
        font-size: var(--mk-font-size-md);
        line-height: var(--mk-line-height-normal);
      }
      @media (max-width: 560px) {
        .intro-inventory__row {
          grid-template-columns: 1fr;
          gap: var(--mk-space-1);
        }
      }
      .intro-footcta {
        margin-top: var(--mk-space-10);
        padding-top: var(--mk-space-6);
        border-top: 1px solid var(--mk-border);
      }
    `,
  ],
})
export class IntroductionPage {
  private readonly router = inject(Router);

  protected readonly features: Feature[] = [
    {
      icon: 'palette',
      title: 'CSS-variable theming',
      body: 'Re-brand the entire library by overriding --mk-* tokens. No SCSS recompile, no build step.',
    },
    {
      icon: 'sun-moon',
      title: 'Light & dark built in',
      body: 'Follows the OS preference automatically, or switch explicitly with the signal-based MkThemeService.',
    },
    {
      icon: 'zap',
      title: 'Signals everywhere',
      body: 'input(), model() and output() with OnPush. Fast, reactive, zoneless-ready.',
    },
    {
      icon: 'accessibility',
      title: 'Accessible by design',
      body: 'WCAG 2.1 AA: keyboard nav, focus management, aria wiring and live regions throughout.',
    },
    {
      icon: 'package',
      title: 'Publishable package',
      body: 'Ships as a standard Angular package (FESM2022 + typings) — npm install @mk-kit/ui.',
    },
    {
      icon: 'compass',
      title: 'Admin-oriented',
      body: 'App shell, collapsible sidebar nav, sortable tables, stat cards, dialogs and toasts.',
    },
  ];

  protected readonly inventory: { title: string; blurb: string }[] = [
    {
      title: 'Forms & inputs',
      blurb:
        'Around 40 controls: buttons, form fields, text/number/password/OTP inputs, selects & autocomplete, multi-select, tag input, mentions, transfer list, date & time pickers, phone/postal/payment inputs, signature pad, on-screen keypad & keyboard, toggles, sliders, rating and color picker.',
    },
    {
      title: 'Media',
      blurb:
        'Images with lightbox, image gallery, carousel, cropper and a full media manager.',
    },
    {
      title: 'Data display',
      blurb:
        'Badges, chips, tags, avatars, cards, lists, description lists, tree, icons, empty states, timeline, kanban board, countdown, QR code, diff, JSON viewer, virtual scroll, markdown and log rendering.',
    },
    {
      title: 'Tables & grids',
      blurb:
        'Sortable, paginated data table & grid with inline editing, row details, grouping, sticky headers and a reactive data source.',
    },
    {
      title: 'Charts',
      blurb:
        'Line, bar, scatter, sparkline and heatmaps for trends; donut, gauge, funnel, radar, treemap and progress ring for proportion & KPI.',
    },
    {
      title: 'Navigation & layout',
      blurb:
        'App shell, tabs, accordion, breadcrumbs, menus, drawer, stepper, command palette, context menu, toolbar, page header, splitter and scroll area.',
    },
    {
      title: 'Feedback & overlays',
      blurb:
        'Dialogs, toasts, snackbar, alerts, banners, tooltips, popovers, hovercard, popconfirm, bottom sheet, notification center, result pages, product tours, spinners, progress and skeletons.',
    },
    {
      title: 'Editors',
      blurb: 'Block-based content editor and a rich-text (WYSIWYG) editor.',
    },
    {
      title: 'Directives & utilities',
      blurb:
        'Drag & drop, hotkeys, input mask, ripple, scrollspy, copy-to-clipboard, click-outside, autofocus, infinite scroll, intersection observer and permission directives.',
    },
  ];

  protected go(path: string): void {
    this.router.navigateByUrl(path);
  }
}
