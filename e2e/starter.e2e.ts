import { device, element, by, expect as detoxExpect } from 'detox';

describe('My Day Planner smoke', () => {
  beforeAll(async () => {
    await device.launchApp({ newInstance: true });
  });

  it('shows home tab', async () => {
    await detoxExpect(element(by.text('My Day Planner'))).toBeVisible();
  });
});
