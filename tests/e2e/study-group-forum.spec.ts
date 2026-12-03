import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.route('**/api/auth/me', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ id: 1, email: 'e2e@example.com', displayName: 'E2E User' }),
    });
  });
});

test('opens the populated forum mockup from My Study Groups', async ({ page }) => {
  await page.goto('/study-groups');
  await expect(page.getByRole('button', { name: 'Open CST438 Study Buddies' })).toBeVisible();
  await page.getByRole('button', { name: 'Open CST438 Study Buddies' }).click();

  await expect(page).toHaveURL(/\/study-group\/mock$/);
  await expect(page.getByTestId('study-group-forum-title')).toHaveText('CST438 Study Buddies');
  await expect(page.getByText('Welcome to the group!', { exact: false })).toBeVisible();
  await expect(page.getByLabel('New forum message')).toBeVisible();
});

test('displays group information and members in the forum popup', async ({ page }) => {
  await page.goto('/study-group/mock');
  await page.getByRole('button', { name: 'View study group information' }).click();

  const popup = page.getByRole('dialog', { name: 'Group Information' });
  await expect(popup).toBeVisible();
  await expect(popup.getByText('Group Information', { exact: true })).toBeVisible();
  await expect(popup.getByText('CST438', { exact: true })).toBeVisible();
  await expect(popup.getByText('E2E User 👑', { exact: true })).toBeVisible();
  await expect(popup.getByText('Jamie Lee', { exact: true })).toBeVisible();
  await expect(popup.getByText('Taylor Smith', { exact: true })).toBeVisible();
  await expect(popup.getByText('Your Name', { exact: true })).toBeVisible();
  await expect(popup.getByRole('button', { name: 'Transfer Ownership' })).toBeVisible();
  await expect(popup.getByRole('button', { name: 'Leave Group' })).toBeVisible();
});

test('posts a message in the forum mockup', async ({ page }) => {
  await page.goto('/study-group/mock');
  await page.getByLabel('New forum message').fill('I can bring practice questions too.');
  await page.getByRole('button', { name: 'Send message' }).click();

  await expect(page.getByText('I can bring practice questions too.', { exact: true })).toBeVisible();
  await expect(page.getByLabel('New forum message')).toHaveValue('');
});

test('returns to My Study Groups from the forum page', async ({ page }) => {
  await page.goto('/study-group/mock');
  await page.getByRole('button', { name: 'Back to My Study Groups' }).click();
  await expect(page).toHaveURL(/\/study-groups$/);
});

test('leaves a non-owned group with a DELETE request', async ({ page }) => {
  let leaveRequestReceived = false;
  await page.route('**/groups/1/forum', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        group: { id: 1, name: 'CST438 Study Group', course: 'CST438', description: 'Review group', ownerId: 2 },
        members: [
          { id: 1, displayName: 'E2E User', owner: false },
          { id: 2, displayName: 'Group Owner', owner: true },
        ],
        messages: [],
        currentUserId: 1,
      }),
    });
  });
  await page.route('**/groups/1/members/me', async (route) => {
    expect(route.request().method()).toBe('DELETE');
    leaveRequestReceived = true;
    await route.fulfill({ status: 204 });
  });

  await page.goto('/study-group/1');
  await page.getByRole('button', { name: 'View study group information' }).click();
  await page.getByRole('button', { name: 'Leave Group' }).click();
  await page.getByRole('button', { name: 'Confirm leave group' }).click();

  await expect(page.getByTestId('group-feedback')).toContainText('You left the study group.');
  expect(leaveRequestReceived).toBe(true);
});

test('transfers ownership with a PATCH request', async ({ page }) => {
  let transferRequestReceived = false;
  await page.route('**/groups/1/forum', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        group: { id: 1, name: 'CST438 Study Group', course: 'CST438', description: 'Review group', ownerId: 1 },
        members: [
          { id: 1, displayName: 'E2E User', owner: true },
          { id: 2, displayName: 'Jamie Lee', owner: false },
        ],
        messages: [],
        currentUserId: 1,
      }),
    });
  });
  await page.route('**/groups/1/owner', async (route) => {
    expect(route.request().method()).toBe('PATCH');
    transferRequestReceived = true;
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ groupId: 1, ownerId: 2 }),
    });
  });

  await page.goto('/study-group/1');
  await page.getByRole('button', { name: 'View study group information' }).click();
  await page.getByRole('button', { name: 'Transfer Ownership' }).click();
  await page.getByRole('button', { name: 'Make Jamie Lee new owner' }).click();
  await page.getByRole('button', { name: 'Confirm ownership transfer' }).click();

  await expect(page.getByTestId('group-feedback')).toContainText('Jamie Lee is now the group owner.');
  expect(transferRequestReceived).toBe(true);
});
