import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import {
  MkButton,
  MkFormField,
  MkInput,
  MkNumberInput,
  MkRadio,
  MkRadioGroup,
  type MkRange,
  MkRangeSlider,
  MkSelect,
  MkSwitch,
  MkTagInput,
  MkCard,
} from '@mk-kit/ui';
import { BoxOffice } from './box-office-store';
import { DocsPane } from './look';

interface Settings {
  name: string;
  currency: unknown;
  limit: number | null;
  hours: MkRange;
  delivery: unknown;
  report: boolean;
  soldOut: boolean;
  team: string[];
}

const SAVED: Settings = {
  name: 'The Poster House',
  currency: 'EUR',
  limit: 8,
  hours: [10, 22],
  delivery: 'email',
  report: true,
  soldOut: true,
  team: ['iga@example.com', 'lars@example.com'],
};

@Component({
  selector: 'docs-office-settings',
  imports: [
    DocsPane,
    MkButton,
    MkFormField,
    MkInput,
    MkNumberInput,
    MkRadio,
    MkRadioGroup,
    MkRangeSlider,
    MkSelect,
    MkSwitch,
    MkTagInput,
    MkCard,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="grid">
      <mk-card role="region" docsPane class="card card--half card--in" aria-labelledby="set-house">
        <div class="form">
        <h3 id="set-house" class="title">House</h3>
        <mk-form-field label="Name" [error]="form().name.trim() ? null : 'Give the house a name.'" errorOn="always">
          <input mkInput [value]="form().name" (input)="set({ name: $any($event.target).value })" />
        </mk-form-field>
        <mk-form-field label="Currency">
          <mk-select [options]="currencies" [value]="form().currency" (valueChange)="set({ currency: $event })" />
        </mk-form-field>
        <mk-form-field label="Most seats in one order">
          <mk-number-input [min]="1" [max]="20" [value]="form().limit" (valueChange)="set({ limit: $event })" />
        </mk-form-field>
        <div class="hours">
          <span class="hours__label">Open from {{ form().hours[0] }}:00 to {{ form().hours[1] }}:00</span>
          <mk-range-slider
            minLabel="Opening hour"
            maxLabel="Closing hour"
            [min]="6"
            [max]="24"
            [value]="form().hours"
            (valueChange)="set({ hours: $event })"
          />
        </div>
        </div>
      </mk-card>

      <mk-card role="region" docsPane class="card card--half card--in" style="--i: 1" aria-labelledby="set-messages">
        <div class="form">
        <h3 id="set-messages" class="title">Messages</h3>
        <mk-switch [checked]="form().report" (checkedChange)="set({ report: $event })">Weekly report</mk-switch>
        <mk-switch [checked]="form().soldOut" (checkedChange)="set({ soldOut: $event })">Tell me when an event is almost sold out</mk-switch>
        <mk-form-field label="Send them to" hint="Press Enter after each address.">
          <mk-tag-input [value]="form().team" (valueChange)="set({ team: $event })" />
        </mk-form-field>
        <div>
          <span id="set-delivery" class="hours__label">Guests get their tickets</span>
          <mk-radio-group aria-labelledby="set-delivery" [value]="form().delivery" (valueChange)="set({ delivery: $event })">
            <mk-radio value="email">By email</mk-radio>
            <mk-radio value="door">At the door</mk-radio>
          </mk-radio-group>
        </div>
        </div>
      </mk-card>
    </div>

    <div class="tray">
      @if (changed()) {
        <div docsPane="float" class="tray__bar" role="group" aria-label="Unsaved changes" animate.enter="tray__bar--in" animate.leave="tray__bar--out">
          <span class="tray__text">Unsaved changes</span>
          <button mkButton size="sm" variant="ghost" tone="neutral" [disabled]="saving()" (click)="form.set(saved())">Discard</button>
          <button mkButton size="sm" [loading]="saving()" [disabled]="!form().name.trim()" (click)="save()">Save</button>
        </div>
      }
    </div>
  `,
  styleUrl: './office-view.css',
  styles: `
    .form {
      display: grid;
      align-content: start;
      gap: var(--mk-space-5);
    }
    .form .title {
      margin: 0;
    }
    .hours__label {
      display: block;
      margin-bottom: var(--mk-space-3);
      color: var(--mk-text);
      font-size: var(--mk-font-size-sm);
      font-weight: var(--mk-font-weight-medium);
    }
  `,
})
export class OfficeSettings {
  private readonly office = inject(BoxOffice);
  protected readonly currencies = [
    { label: 'Euro', value: 'EUR' },
    { label: 'Polish złoty', value: 'PLN' },
    { label: 'British pound', value: 'GBP' },
  ];
  protected readonly saved = signal<Settings>(SAVED);
  protected readonly form = signal<Settings>(SAVED);
  protected readonly saving = signal(false);
  protected readonly changed = computed(() => JSON.stringify(this.form()) !== JSON.stringify(this.saved()));

  protected set(part: Partial<Settings>): void {
    this.form.update((form) => ({ ...form, ...part }));
  }

  protected async save(): Promise<void> {
    this.saving.set(true);
    await new Promise((done) => setTimeout(done, 700));
    this.saved.set(this.form());
    this.saving.set(false);
    this.office.say('Settings saved.');
  }
}
