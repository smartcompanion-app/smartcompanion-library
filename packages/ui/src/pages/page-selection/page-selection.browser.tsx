import { render, h, describe, it, expect } from '@stencil/vitest';
import { Menu, StationListFacade, StationSource, TranslationKey } from '../../contracts';

const facade = {
  getMenuService: () =>
    ({
      enable: () => Promise.resolve(),
    }) as Menu,
  getStationService: () =>
    ({
      getStations: () => Promise.resolve([]),
    }) as unknown as StationSource,
  __: (key: TranslationKey) => {
    switch (key) {
      case 'menu-selection':
        return 'Station Selection';
      case 'label-delete':
        return 'Löschen';
      default:
        return key;
    }
  },
} as StationListFacade;

const getNumpadButton = (root: HTMLElement, testId: string) => {
  return root.querySelector('sc-numpad')!.shadowRoot!.querySelector(`[data-testid="${testId}"]`) as HTMLElement;
};

const getInput = (root: HTMLElement) => {
  return root.querySelector('[data-testid="numpad-input"]')!;
};

describe('sc-page-selection', () => {
  it('names the icon buttons with the texts of the data, or in English', async () => {
    const { root, waitForChanges } = await render(<sc-page-selection facade={facade}></sc-page-selection>);
    await waitForChanges();

    expect(getNumpadButton(root, 'numpad-button-delete').getAttribute('aria-label')).toBe('Löschen');
    // the facade answers a missing text with its key
    expect(getNumpadButton(root, 'numpad-button-confirm').getAttribute('aria-label')).toBe('Confirm');
  });

  it('should type 4 and 2, showing each entry in the input', async () => {
    const { root, waitForChanges } = await render(<sc-page-selection facade={facade}></sc-page-selection>);
    await waitForChanges();

    getNumpadButton(root, 'numpad-button-4').click();
    await waitForChanges();
    expect(getInput(root).textContent).toBe('4');

    getNumpadButton(root, 'numpad-button-2').click();
    await waitForChanges();
    expect(getInput(root).textContent).toBe('42');
  });

  it('should replace last digit when typing on a filled 2-digit numpad', async () => {
    const { root, waitForChanges } = await render(<sc-page-selection facade={facade}></sc-page-selection>);
    await waitForChanges();

    getNumpadButton(root, 'numpad-button-4').click();
    await waitForChanges();
    getNumpadButton(root, 'numpad-button-2').click();
    await waitForChanges();
    getNumpadButton(root, 'numpad-button-3').click();
    await waitForChanges();

    expect(getInput(root).textContent).toBe('43');
  });

  it('should delete numpad input one digit at a time', async () => {
    const { root, waitForChanges } = await render(<sc-page-selection facade={facade}></sc-page-selection>);
    await waitForChanges();

    getNumpadButton(root, 'numpad-button-4').click();
    await waitForChanges();
    getNumpadButton(root, 'numpad-button-2').click();
    await waitForChanges();

    getNumpadButton(root, 'numpad-button-delete').click();
    await waitForChanges();
    expect(getInput(root).textContent).toBe('4');

    getNumpadButton(root, 'numpad-button-delete').click();
    await waitForChanges();
    expect(getInput(root).textContent).toBe('');
  });

  it('should clear input when confirming', async () => {
    const { root, waitForChanges } = await render(<sc-page-selection facade={facade}></sc-page-selection>);
    await waitForChanges();

    getNumpadButton(root, 'numpad-button-4').click();
    await waitForChanges();
    getNumpadButton(root, 'numpad-button-2').click();
    await waitForChanges();
    expect(getInput(root).textContent).toBe('42');

    getNumpadButton(root, 'numpad-button-confirm').click();
    await waitForChanges();
    expect(getInput(root).textContent).toBe('');
  });
});
