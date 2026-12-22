import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { SCAFFOLD_RECIPES } from '../../../../../mcp/src/scaffolds';
import { McpPage } from './mcp-page';

describe('McpPage', () => {
  it('shows the setup command and describes every tool and recipe of the server', async () => {
    await TestBed.configureTestingModule({
      imports: [McpPage],
      providers: [provideZonelessChangeDetection(), provideRouter([])],
    }).compileComponents();
    const fixture = TestBed.createComponent(McpPage);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.textContent).toContain('claude mcp add mk-kit -- npx -y @mk-kit/mcp');
    for (const recipe of SCAFFOLD_RECIPES) expect(el.textContent).toContain(recipe);
    expect(el.querySelectorAll('.docs-props tbody tr').length).toBe(5);
  });
});
