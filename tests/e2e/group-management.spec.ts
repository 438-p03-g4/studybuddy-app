import { expect, test } from '@playwright/test';

const randomGroups = [
  { id: 1, name: 'CST438 Study Group', course: 'CST438' },
  { id: 2, name: 'Mobile Developers', course: 'CST499' },
];

const joinableGroup = {
  id: '99',
  name: 'Joinable Test Group',
  course: 'CST438',
};

test.beforeEach(async ({ page }) => {
  await page.route('**/api/auth/me', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        id: 1,
        email: 'e2e@example.com',
        displayName: 'E2E User',
      }),
    });
  });
});

test('updates the display name with a PATCH request', async ({ page }) => {
  let displayNameRequestReceived = false;
  await page.route('**/api/auth/me/display-name', async (route) => {
    expect(route.request().method()).toBe('PATCH');
    displayNameRequestReceived = true;
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ id: 1, email: 'e2e@example.com', displayName: 'Updated User' }),
    });
  });

  await page.goto('/');
  await page.getByRole('button', { name: 'Open account settings' }).click();
  await page.getByText('User Settings', { exact: true }).click();
  await page.getByPlaceholder('Your display name').fill('Updated User');
  await page.getByRole('button', { name: 'Save settings' }).click();

  await expect(page.getByText('Updated User', { exact: true })).toBeVisible();
  expect(displayNameRequestReceived).toBe(true);
});

test('deletes the account with a DELETE request', async ({ page }) => {
  let deleteRequestReceived = false;
  await page.route('**/api/auth/me', async (route) => {
    if (route.request().method() === 'DELETE') {
      deleteRequestReceived = true;
      await route.fulfill({ status: 204 });
      return;
    }

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ id: 1, email: 'e2e@example.com', displayName: 'E2E User' }),
    });
  });
  page.on('dialog', (dialog) => void dialog.accept());

  await page.goto('/');
  await page.getByRole('button', { name: 'Open account settings' }).click();
  await page.getByText('User Settings', { exact: true }).click();
  await page.getByRole('button', { name: 'Delete account' }).click();

  await expect.poll(() => deleteRequestReceived).toBe(true);
  await expect(page).toHaveURL(/\/login$/);
});

test('opens My Study Groups and shows the available group links', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Open menu' }).click();
  await page.getByText('My Study Groups', { exact: true }).click();

  await expect(page).toHaveURL(/\/study-groups$/);
  await expect(page.getByText('My Study Groups', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Open CST438 Study Buddies' })).toBeVisible();
});

test('searches groups and opens the group creation page', async ({ page }) => {
  await page.route('**/groups*', async (route) => {
    const query = new URL(route.request().url()).searchParams.get('query');
    const groups = query ? [randomGroups[0]] : randomGroups;

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(groups),
    });
  });

  await page.goto('/find-study-groups');
  await expect(page.getByText('CST438 Study Group', { exact: true })).toBeVisible();
  await expect(page.getByText('Mobile Developers', { exact: true })).toBeVisible();

  await page.getByLabel('Search study groups').fill('CST438');
  await expect(page.getByText('CST438 Study Group', { exact: true })).toBeVisible();
  await expect(page.getByText('Mobile Developers', { exact: true })).toHaveCount(0);

  await page.getByRole('button', { name: 'Create Group' }).click();
  await expect(page).toHaveURL(/\/create-group$/);
  await expect(page.getByText('Create Study Group', { exact: true })).toBeVisible();
});

test('joins a group, shows a success popup, and removes it from the results', async ({ page }) => {
  let joinRequestReceived = false;
  let hasJoined = false;

  await page.route('**/groups**', async (route) => {
    if (route.request().method() === 'POST') {
      joinRequestReceived = true;
      hasJoined = true;

      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ groupId: joinableGroup.id, userId: 1 }),
      });
      return;
    }

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(hasJoined ? [] : [joinableGroup]),
    });
  });

  await page.goto('/find-study-groups');
  await expect(page.getByText('Joinable Test Group', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Join Joinable Test Group' }).click();

  await expect(page.getByRole('button', { name: 'Open Joinable Test Group' })).toHaveCount(0);
  await expect(page.getByTestId('group-feedback')).toContainText('You joined Joinable Test Group.');
  expect(joinRequestReceived).toBe(true);
});

test('cancels group creation and resets the form', async ({ page }) => {
  await page.goto('/create-group');
  await page.getByLabel('Group name').fill('Temporary Group');
  await page.getByLabel('Course').fill('CST438');
  await page.getByRole('button', { name: 'Cancel group creation' }).click();

  await expect(page).toHaveURL(/\/find-study-groups$/);
  await page.goto('/create-group');
  await expect(page.getByLabel('Group name')).toHaveValue('');
  await expect(page.getByLabel('Course')).toHaveValue('');
});

test('Open Group posts the form and returns to Find Study Groups', async ({ page }) => {
  let postedGroup: Record<string, unknown> | undefined;

  await page.route('**/groups*', async (route) => {
    if (route.request().method() === 'POST') {
      postedGroup = route.request().postDataJSON() as Record<string, unknown>;
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 9,
          name: postedGroup.name,
          course: postedGroup.course,
          iconUrl: postedGroup.iconUrl,
          description: postedGroup.description,
        }),
      });
      return;
    }

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: '[]',
    });
  });

  await page.goto('/create-group');
  await page.getByLabel('Group name').fill('CST438 Group');
  await page.getByLabel('Group icon image URL').fill('https://example.com/icon.png');
  await page.getByLabel('Course').fill('CST438');
  await page.getByLabel('Group description').fill('Weekly study sessions');
  await page.getByRole('button', { name: 'Open Group' }).click();

  await expect(page).toHaveURL(/\/find-study-groups$/);
  expect(postedGroup).toEqual({
    name: 'CST438 Group',
    course: 'CST438',
    iconUrl: 'https://example.com/icon.png',
    description: 'Weekly study sessions',
  });
});
