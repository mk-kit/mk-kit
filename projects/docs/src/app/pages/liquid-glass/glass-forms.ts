import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  computed,
  effect,
  inject,
  signal,
  viewChild,
  type WritableSignal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { type AbstractControl, NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  MkButton,
  MkButtonToggle,
  MkButtonToggleGroup,
  type MkCardBrand,
  MkCard,
  MkCardNumberInput,
  MkCheckbox,
  MkChip,
  MkColorPicker,
  MkCurrencyInput,
  MkDatePicker,
  MkFileUpload,
  MkFormField,
  MkIcon,
  MkInput,
  MkNumberInput,
  MkOtp,
  MkPasswordInput,
  MkPhoneInput,
  MkPostalCodeInput,
  MkRating,
  MkSelect,
  MkStep,
  MkStepper,
  MkTaxIdInput,
  MkThemeService,
  MkTimePicker,
} from '@mk-kit/ui';
import { MkMask } from '@mk-kit/ui/directives';
import { GlassBackdrop } from './glass-backdrop';
import { PresetOverlays } from '../../shared/preset-overlays';
import { DocsPane, Look } from './look';
import { SendButton, type Sending } from './send-button';
import { followQuarterSpeed } from './slow-motion';

const CODE = '246810';

/** Six working forms on glass. They validate for real and send nothing. */
@Component({
  selector: 'docs-glass-forms',
  imports: [
    DocsPane,
    GlassBackdrop,
    MkButton,
    MkButtonToggle,
    MkButtonToggleGroup,
    MkCard,
    MkCardNumberInput,
    MkCheckbox,
    MkChip,
    MkColorPicker,
    MkCurrencyInput,
    MkDatePicker,
    MkFileUpload,
    MkFormField,
    MkIcon,
    MkInput,
    MkMask,
    MkNumberInput,
    MkOtp,
    MkPasswordInput,
    MkPhoneInput,
    MkPostalCodeInput,
    MkRating,
    MkSelect,
    MkStep,
    MkStepper,
    MkTaxIdInput,
    MkTimePicker,
    ReactiveFormsModule,
    SendButton,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './glass-forms.html',
  styleUrl: './glass-forms.css',
})
export class GlassForms {
  protected readonly theme = inject(MkThemeService);
  protected readonly look = inject(Look);
  private readonly stage = viewChild.required<ElementRef<HTMLElement>>('stage');
  private readonly make = inject(NonNullableFormBuilder);
  private readonly timers = new Set<ReturnType<typeof setTimeout>>();

  /* --- account ----------------------------------------------------------- */
  protected readonly joining = signal(false);
  protected readonly account = this.make.group({
    name: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
    stay: [true],
  });
  protected readonly accountState = signal<Sending>('idle');

  /* --- payment ----------------------------------------------------------- */
  protected readonly payment = this.make.group({
    number: ['4242424242424242', Validators.required],
    holder: ['Ada Lindqvist', Validators.required],
    until: ['08/29', [Validators.required, Validators.pattern(/^(0[1-9]|1[0-2])\/?\d{2}$/)]],
    code: ['', [Validators.required, Validators.pattern(/^\d{3}$/)]],
  });
  protected readonly paymentState = signal<Sending>('idle');
  protected readonly flipped = signal(false);
  protected readonly brand = signal<MkCardBrand | null>('visa');
  private readonly paying = toSignal(this.payment.valueChanges, { initialValue: this.payment.value });
  protected readonly face = computed(() => {
    const { number = '', holder = '', until = '', code = '' } = this.paying();
    const digits = number.replace(/\D/g, '').padEnd(16, '•').slice(0, 16);
    const date = until.replace(/\D/g, '').padEnd(4, '•');
    return {
      digits: digits.match(/.{4}/g)!,
      holder: holder || 'Your name',
      until: `${date.slice(0, 2)}/${date.slice(2, 4)}`,
      code: code || '•••',
    };
  });

  /* --- one-time code ----------------------------------------------------- */
  protected readonly code = signal('');
  protected readonly codeState = signal<'idle' | 'wrong' | 'right'>('idle');

  /* --- a new event, in three steps --------------------------------------- */
  protected readonly step = signal(0);
  protected readonly event = this.make.group({
    about: this.make.group({
      title: ['', [Validators.required, Validators.minLength(3)]],
      kind: ['music'],
      color: ['#2743c9'],
    }),
    when: this.make.group({
      day: [null as Date | null, Validators.required],
      time: ['19:30' as string | null, Validators.required],
    }),
    tickets: this.make.group({
      price: [28 as number | null, [Validators.required, Validators.min(1)]],
      seats: [120 as number | null, [Validators.required, Validators.min(1)]],
    }),
  });
  protected readonly eventState = signal<Sending>('idle');
  protected readonly steps = [this.event.controls.about, this.event.controls.when, this.event.controls.tickets];
  protected readonly reached = signal(0);
  protected readonly kinds = [
    { label: 'Music', value: 'music' },
    { label: 'Film', value: 'film' },
  ];
  protected readonly colors = ['#2743c9', '#e2452b', '#e8a91c', '#1f7a5a', '#f08fb0'];

  /* --- invoice ----------------------------------------------------------- */
  protected readonly countries = [
    { label: 'Poland', value: 'PL' },
    { label: 'Germany', value: 'DE' },
    { label: 'Italy', value: 'IT' },
  ];
  protected readonly invoice = this.make.group({
    company: ['', Validators.required],
    country: ['PL'],
    tax: ['', Validators.required],
    postal: ['', Validators.required],
    phone: ['' as unknown],
  });
  protected readonly country = toSignal(this.invoice.controls.country.valueChanges, { initialValue: 'PL' });
  protected readonly invoiceState = signal<Sending>('idle');

  /* --- feedback ---------------------------------------------------------- */
  protected readonly good = ['Sound', 'Seats', 'Staff', 'Price'];
  protected readonly liked = signal<ReadonlySet<string>>(new Set(['Sound']));
  protected readonly feedback = this.make.group({
    stars: [0, Validators.min(1)],
    words: ['', Validators.maxLength(160)],
  });
  private readonly words = toSignal(this.feedback.controls.words.valueChanges, { initialValue: '' });
  protected readonly left = computed(() => 160 - this.words().length);
  protected readonly feedbackState = signal<Sending>('idle');

  constructor() {
    const overlays = inject(PresetOverlays);
    effect(() => overlays.dress(this.theme.isHighContrast() ? null : this.look.preset, this.look.tokens()));
    effect(() => {
      const name = this.account.controls.name;
      if (this.joining()) name.enable();
      else name.disable();
    });
    // Another country, another shape of the number.
    effect(() => {
      this.country();
      this.invoice.patchValue({ tax: '', postal: '' });
      this.invoice.controls.tax.markAsUntouched();
      this.invoice.controls.postal.markAsUntouched();
    });
    followQuarterSpeed(this.stage);
    inject(DestroyRef).onDestroy(() => this.timers.forEach(clearTimeout));
  }

  /** Sends nowhere: waits a moment, shows the tick, and is ready again. */
  protected send(form: AbstractControl, state: WritableSignal<Sending>, event: Event): void {
    if (state() !== 'idle') return;
    if (form.invalid) {
      form.markAllAsTouched();
      this.shake(event.currentTarget as HTMLElement);
      return;
    }
    state.set('busy');
    this.later(900, () => state.set('done'));
    this.later(3600, () => state.set('idle'));
  }

  protected next(event: Event): void {
    const at = this.step();
    if (this.steps[at].invalid) {
      this.steps[at].markAllAsTouched();
      this.shake((event.currentTarget as HTMLElement).closest('form')!);
      return;
    }
    if (at < 2) {
      this.reached.update((reached) => Math.max(reached, at + 1));
      this.step.set(at + 1);
      return;
    }
    const missing = this.steps.findIndex((step) => step.invalid);
    if (missing >= 0) {
      this.steps[missing].markAllAsTouched();
      this.step.set(missing);
      return;
    }
    this.send(this.event, this.eventState, event);
  }

  protected check(code: string, field: HTMLElement): void {
    this.code.set(code);
    if (code.length < CODE.length) {
      if (code) this.codeState.set('idle');
      return;
    }
    if (code === CODE) {
      this.codeState.set('right');
      return;
    }
    this.codeState.set('wrong');
    this.shake(field);
    this.later(700, () => {
      this.code.set('');
      field.querySelector('input')?.focus();
    });
  }

  protected again(): void {
    this.code.set('');
    this.codeState.set('idle');
  }

  protected like(what: string, on: boolean): void {
    this.liked.update((old) => {
      const next = new Set(old);
      if (on) next.add(what);
      else next.delete(what);
      return next;
    });
  }

  private shake(el: HTMLElement): void {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    el.animate({ translate: ['0', '-9px', '8px', '-6px', '4px', '0'] }, { duration: 420, easing: 'ease-out' });
  }

  private later(delay: number, run: () => void): void {
    const timer = setTimeout(() => {
      this.timers.delete(timer);
      run();
    }, delay);
    this.timers.add(timer);
  }
}
