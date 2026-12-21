import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  computed,
  effect,
  inject,
  linkedSignal,
  signal,
  viewChild,
} from '@angular/core';
import {
  MkAvatar,
  MkButton,
  type MkCommand,
  MkCommandPalette,
  MkDescItem,
  MkDescriptionList,
  MkDrawer,
  MkIcon,
  MkMenu,
  MkMenuItem,
  MkMenuTrigger,
  MkNotificationCenter,
  MkOverlayService,
  MkThemeService,
  MkToastService,
} from '@mk-kit/ui';
import { MkSelectionLens } from '@mk-kit/ui/directives';
import type { Order } from './box-office-data';
import { BoxOffice, type View, euro } from './box-office-store';
import { GlassBackdrop } from './glass-backdrop';
import { PresetOverlays } from '../../shared/preset-overlays';
import { DocsPane, Look } from './look';
import { OfficeCalendar } from './office-calendar';
import { OfficeOrders } from './office-orders';
import { OfficeOverview } from './office-overview';
import { OfficeSettings } from './office-settings';
import { DocsPoster } from './posters';
import { followQuarterSpeed } from './slow-motion';

const VIEWS: readonly { name: View; icon: string }[] = [
  { name: 'Overview', icon: 'layout-dashboard' },
  { name: 'Orders', icon: 'ticket' },
  { name: 'Calendar', icon: 'calendar' },
  { name: 'Settings', icon: 'settings' },
];

/** The office behind the poster wall: a dashboard of stock controls under glass. */
@Component({
  selector: 'docs-box-office',
  imports: [
    DocsPane,
    DocsPoster,
    GlassBackdrop,
    MkAvatar,
    MkButton,
    MkCommandPalette,
    MkDescItem,
    MkDescriptionList,
    MkDrawer,
    MkIcon,
    MkMenu,
    MkMenuItem,
    MkMenuTrigger,
    MkNotificationCenter,
    MkSelectionLens,
    OfficeCalendar,
    OfficeOrders,
    OfficeOverview,
    OfficeSettings,
  ],
  providers: [BoxOffice],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './box-office.html',
  styleUrl: './box-office.css',
})
export class BoxOfficeStage {
  protected readonly theme = inject(MkThemeService);
  protected readonly look = inject(Look);
  protected readonly office = inject(BoxOffice);
  private readonly stage = viewChild.required<ElementRef<HTMLElement>>('stage');
  private readonly page = viewChild.required<ElementRef<HTMLElement>>('page');

  protected readonly views = VIEWS;
  protected readonly finding = signal(false);
  protected readonly euro = euro;
  /** The last opened order stays in the drawer while it slides away. */
  protected readonly shownOrder = linkedSignal<Order | null, Order | null>({
    source: this.office.opened,
    computation: (order, previous) => order ?? previous?.value ?? null,
  });

  protected readonly commands = computed<MkCommand[]>(() => [
    ...VIEWS.map(({ name, icon }) => ({ id: name, label: name, icon, group: 'Go to', run: () => this.show(name) })),
    {
      id: 'refresh',
      label: 'Load new sales',
      icon: 'refresh',
      group: 'Actions',
      run: () => {
        this.show('Overview');
        void this.office.refresh();
      },
    },
    ...this.office.orders().slice(0, 12).map((order) => ({
      id: order.id,
      label: `${order.id}, ${order.guest}`,
      hint: order.event,
      icon: 'receipt',
      group: 'Latest orders',
      // after the palette has closed and handed the focus back
      run: () => setTimeout(() => this.office.opened.set(order)),
    })),
  ]);

  constructor() {
    const overlays = inject(PresetOverlays);
    const [dialogs, toast] = [inject(MkOverlayService), inject(MkToastService)];
    effect(() => overlays.dress(this.theme.isHighContrast() ? null : this.look.preset, this.look.tokens()));
    inject(DestroyRef).onDestroy(() => {
      dialogs.closeAll();
      toast.clear();
    });
    // Every view starts at its top.
    effect(() => {
      this.office.view();
      this.page().nativeElement.scrollTop = 0;
    });
    followQuarterSpeed(this.stage);
  }

  show(view: View): void {
    this.office.show(view);
  }
}
