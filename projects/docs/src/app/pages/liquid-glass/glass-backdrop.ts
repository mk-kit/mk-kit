import { isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  PLATFORM_ID,
  computed,
  effect,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { MkThemeService } from '@mk-kit/ui';
import { SHADERS, VERTEX } from './backdrop-shaders';
import { DocsPoster, POSTERS } from './posters';

export const BACKDROPS = [
  { id: 'shapes', name: 'Shapes' },
  { id: 'posters', name: 'Posters' },
  { id: 'paint', name: 'Paint' },
  { id: 'chrome', name: 'Chrome' },
  { id: 'cells', name: 'Cells' },
  { id: 'tunnel', name: 'Tunnel' },
  { id: 'grid', name: 'Grid' },
  { id: 'mist', name: 'Mist' },
] as const;
export type Backdrop = (typeof BACKDROPS)[number]['id'];

/** Everything on glass is blurred again on each new frame, so 30 of them a second are plenty. */
const FRAME = 1000 / 30;

/** Rows of posters for the drifting wall: each starts somewhere else. */
const COLUMNS = [0, 3, 5, 1, 6].map((from) => [...POSTERS.slice(from), ...POSTERS.slice(0, from)].slice(0, 4));

/**
 * What the glass lies on. Stands still with reduced motion, off screen and
 * while `playing` is off; without WebGL the plain shapes stay.
 */
@Component({
  selector: 'docs-glass-backdrop',
  imports: [DocsPoster],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true', '[class.paused]': '!playing() || !seen()' },
  template: `
    @if (kind() === 'posters') {
      <div class="posters">
        @for (column of columns; track $index) {
          <div class="column" [class.column--down]="$odd">
            @for (poster of column; track poster.id) {
              <docs-poster [art]="poster.id" />
            }
            @for (poster of column; track poster.id) {
              <docs-poster [art]="poster.id" />
            }
          </div>
        }
      </div>
    }
    <canvas #canvas [hidden]="!painted()"></canvas>
  `,
  styles: `
    :host {
      position: absolute;
      inset: 0;
      overflow: clip;
      background:
        radial-gradient(circle at 86% 18%, #e8a91c 0 9rem, transparent 9.05rem),
        radial-gradient(circle at 30% 34%, #e2452b 0 11rem, transparent 11.05rem),
        radial-gradient(circle at 100% 78%, #1f7a5a 0 17rem, transparent 17.05rem),
        radial-gradient(circle at 18% 108%, #f08fb0 0 18rem, transparent 18.05rem),
        #2743c9;
    }
    canvas {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
    }
    canvas[hidden] {
      display: none;
    }
    .posters {
      position: absolute;
      inset: -20% -8%;
      display: grid;
      grid-template-columns: repeat(5, minmax(9rem, 1fr));
      gap: 1rem;
      rotate: -8deg;
      background: #17141f;
    }
    .column {
      display: grid;
      gap: 1rem;
      align-content: start;
      animation: climb 70s linear infinite;
    }
    .column--down {
      animation-direction: reverse;
      animation-duration: 90s;
    }
    .paused .column,
    :host(.paused) .column {
      animation-play-state: paused;
    }
    /* half of the doubled column, with half a gap */
    @keyframes climb {
      to {
        translate: 0 calc(-50% - 0.5rem);
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .column {
        animation: none;
      }
    }
  `,
})
export class GlassBackdrop {
  readonly kind = input<Backdrop>('shapes');
  readonly playing = input(true);

  private readonly theme = inject(MkThemeService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  protected readonly columns = COLUMNS;
  protected readonly seen = signal(true);
  private readonly broken = signal(false);

  private readonly source = computed(() => {
    const kind = this.kind();
    return kind === 'shapes' || kind === 'posters' ? null : SHADERS[kind];
  });
  protected readonly painted = computed(() => !!this.source() && !this.broken());

  private readonly mouse = { x: 0.5, y: 0.5, toX: 0.5, toY: 0.5 };
  /** Seconds the picture has been moving for; kept over a pause. */
  private clock = 14;

  constructor() {
    if (!isPlatformBrowser(inject(PLATFORM_ID))) return;
    const still = !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    effect((onCleanup) => {
      const source = this.source();
      if (!source) return;
      const canvas = this.canvas().nativeElement;
      const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
      const program = gl && build(gl, source);
      if (!gl || !program) {
        this.broken.set(true);
        return;
      }
      const dark = this.theme.isDark() ? 1 : 0;
      const moving = this.playing() && this.seen() && !still;
      const place = (name: string) => gl.getUniformLocation(program, name);
      const [size, mouse, t, night] = [place('size'), place('mouse'), place('t'), place('dark')];

      const draw = () => {
        const width = Math.round(canvas.clientWidth * 0.75);
        const height = Math.round(canvas.clientHeight * 0.75);
        if (!width || !height) return;
        if (canvas.width !== width) canvas.width = width;
        if (canvas.height !== height) canvas.height = height;
        gl.viewport(0, 0, width, height);
        gl.uniform2f(size, width, height);
        gl.uniform2f(mouse, this.mouse.x, this.mouse.y);
        gl.uniform1f(t, this.clock);
        gl.uniform1f(night, dark);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      };

      let frame = 0;
      let last = performance.now();
      const loop = (now: number) => {
        frame = requestAnimationFrame(loop);
        const passed = now - last;
        if (passed < FRAME - 4) return;
        last = now;
        // a hidden tab stops the frames: go on from where it was
        this.clock += Math.min(passed, 100) / 1000;
        this.mouse.x += (this.mouse.toX - this.mouse.x) * 0.08;
        this.mouse.y += (this.mouse.toY - this.mouse.y) * 0.08;
        draw();
      };
      // the canvas has no size until it is shown
      const resize = new ResizeObserver(draw);
      resize.observe(canvas);
      draw();
      if (moving) frame = requestAnimationFrame(loop);
      onCleanup(() => {
        cancelAnimationFrame(frame);
        resize.disconnect();
        gl.deleteProgram(program);
      });
    });

    effect((onCleanup) => {
      const host = this.host.nativeElement;
      const watch = new IntersectionObserver(([entry]) => this.seen.set(entry.isIntersecting));
      watch.observe(host);
      // The panes lie on top, so the pointer is followed on what holds them all.
      const area = host.parentElement ?? host;
      const follow = (event: PointerEvent) => {
        const box = host.getBoundingClientRect();
        this.mouse.toX = (event.clientX - box.left) / box.width;
        this.mouse.toY = 1 - (event.clientY - box.top) / box.height;
      };
      area.addEventListener('pointermove', follow, { passive: true });
      onCleanup(() => {
        watch.disconnect();
        area.removeEventListener('pointermove', follow);
      });
    });

    inject(DestroyRef).onDestroy(() => {
      this.canvas().nativeElement.getContext('webgl')?.getExtension('WEBGL_lose_context')?.loseContext();
    });
  }
}

/** Compiles the picture and sets up the one triangle that covers the canvas. */
function build(gl: WebGLRenderingContext, fragment: string): WebGLProgram | null {
  const program = gl.createProgram();
  if (!program) return null;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, 'p');
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  return program;
}
