import {
  ApplicationConfig,
  provideBrowserGlobalErrorListeners,
  provideZonelessChangeDetection,
} from '@angular/core';
import { provideClientHydration } from '@angular/platform-browser';
import {
  PreloadAllModules,
  provideRouter,
  withEnabledBlockingInitialNavigation,
  withInMemoryScrolling,
  withPreloading,
} from '@angular/router';
import { provideMkGlassLight } from '@mk-kit/ui';
import { provideMkExtendedIcons } from '@mk-kit/ui/icon/extended';

import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZonelessChangeDetection(),
    // The pages are prerendered; the app takes over their HTML.
    provideClientHydration(),
    // The docs use the whole Lucide-derived catalogue (gallery, demos), so
    // register it eagerly. Apps can pass a themed subset or a lazy loader to
    // provideMkIcons() instead — see /components/icon.
    provideMkExtendedIcons(),
    // Idle unless the Glass style is on (Appearance menu).
    provideMkGlassLight(),
    provideRouter(
      routes,
      // Leave the prerendered page up until the code of the route is there.
      withEnabledBlockingInitialNavigation(),
      withInMemoryScrolling({
        scrollPositionRestoration: 'enabled',
        anchorScrolling: 'enabled',
      }),
      withPreloading(PreloadAllModules),
    ),
  ],
};
