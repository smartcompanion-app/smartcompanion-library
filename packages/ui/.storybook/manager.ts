import { addons } from 'storybook/manager-api';
import { create } from 'storybook/theming';

// Storybook's own UI in the SmartCompanion brand, after the docs site
// (packages/docs/src/css/custom.css): the owl logo, Titillium Web and the brand
// blue. #217ea5 is the darker shade the docs use where white text sits on the
// colour. Like the docs, it follows the system's light or dark mode.
// The paths are relative: GitHub Pages serves Storybook under /storybook/.

const dark = window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;

const theme = create({
  base: dark ? 'dark' : 'light',
  brandTitle: '<span class="sc-brand"><img src="brand/logo.png" alt="" width="28" height="25" />SmartCompanion</span>',
  brandUrl: 'https://docs.smartcompanion.app/',
  brandTarget: '_self',

  colorPrimary: '#5bb7de',
  colorSecondary: '#217ea5',

  fontBase: "'Titillium Web', 'Helvetica Neue', Helvetica, Arial, sans-serif",

  appBg: dark ? '#1d282d' : '#f0f8fc',
  appBorderRadius: 8,
  textColor: dark ? '#e3e3e3' : '#333333',
  barSelectedColor: dark ? '#8fd0ec' : '#217ea5',
  barHoverColor: dark ? '#8fd0ec' : '#217ea5',
});

addons.setConfig({ theme });
