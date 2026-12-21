import { type BootstrapContext, bootstrapApplication } from '@angular/platform-browser';
import { App } from './app/app';
import { serverConfig } from './app/app.config.server';

/** Entry of the prerender: `ng build docs` runs it once for every page. */
export default (context: BootstrapContext) => bootstrapApplication(App, serverConfig, context);
