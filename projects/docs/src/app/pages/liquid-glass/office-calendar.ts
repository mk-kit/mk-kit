import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import {
  MkButton,
  MkButtonToggle,
  MkButtonToggleGroup,
  type MkCalendarEvent,
  type MkCalendarEventEdit,
  type MkCalendarView,
  MkEventCalendar, MkCard } from '@mk-kit/ui';
import { SCREENINGS, TODAY } from './box-office-data';
import { BoxOffice } from './box-office-store';
import { DocsPane } from './look';

@Component({
  selector: 'docs-office-calendar',
  imports: [DocsPane, MkButton, MkButtonToggle, MkButtonToggleGroup, MkEventCalendar, MkCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div docsPane class="head">
      <mk-button-toggle-group aria-label="Calendar view" [value]="view()" (valueChange)="view.set($any($event))">
        <mk-button-toggle value="month">Month</mk-button-toggle>
        <mk-button-toggle value="week">Week</mk-button-toggle>
        <mk-button-toggle value="day">Day</mk-button-toggle>
      </mk-button-toggle-group>
      <button mkButton variant="soft" tone="neutral" (click)="date.set(today)">Dec 21</button>
    </div>
    <mk-card role="region" docsPane class="card card--in" padding="sm" aria-label="Calendar">
      <mk-event-calendar
        editable
        [events]="events()"
        [firstDayOfWeek]="1"
        [maxPerDay]="2"
        [dayStartHour]="16"
        [dayEndHour]="24"
        [(view)]="view"
        [(viewDate)]="date"
        (eventMove)="move($event)"
        (eventResize)="move($event)"
        (eventClick)="office.say(describe($event))"
      />
      <p class="key quiet">
        <span><i class="dot dot--music"></i> Music</span>
        <span><i class="dot dot--film"></i> Film</span>
        @if (view() !== 'month') {
          <span>Drag an event to move it, or its lower edge to make it longer.</span>
        }
      </p>
    </mk-card>
  `,
  styleUrl: './office-view.css',
  styles: `
    .key {
      display: flex;
      flex-wrap: wrap;
      gap: var(--mk-space-2) var(--mk-space-5);
      margin-top: var(--mk-space-4);
    }
    .dot {
      display: inline-block;
      width: 0.625rem;
      height: 0.625rem;
      border-radius: 50%;
    }
    .dot--music {
      background: var(--music-ink);
    }
    .dot--film {
      background: var(--film-ink);
    }
  `,
})
export class OfficeCalendar {
  protected readonly office = inject(BoxOffice);
  protected readonly events = signal<readonly MkCalendarEvent[]>(SCREENINGS);
  protected readonly today = TODAY;
  protected readonly date = signal(TODAY);
  protected readonly view = signal<MkCalendarView>('month');

  protected describe(event: MkCalendarEvent): string {
    const at = (event.start ?? event.date).toLocaleString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
    return `${event.title}, ${at}`;
  }

  protected move({ event, start, end }: MkCalendarEventEdit): void {
    const moved = { ...event, date: start, start, end };
    this.events.update((all) => all.map((e) => (e === event ? moved : e)));
    this.office.say(this.describe(moved));
  }
}
