const { test, expect } = require('../helpers/coverage-fixture');
const FormHelpers = require('../helpers/form-helpers');

test.describe('Contextual configuration help', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');
    await page.evaluate(() => localStorage.clear());
  });

  test('shows AWS Back-end PrivateLink guidance and restores focus', async ({ page }) => {
    await FormHelpers.selectProvider(page, 'aws');
    const projectPrefix = page.locator('[name="project_prefix"]');
    await projectPrefix.fill('help-check');

    const trigger = page.locator('[data-help-topic="backend-private-link"]');
    await trigger.click();

    const drawer = page.locator('#contextHelpDrawer');
    await expect(drawer).toBeVisible();
    await expect(page.locator('#contextHelpProvider')).toHaveText('AWS guidance');
    await expect(page.locator('#contextHelpTitle')).toHaveText('Back-end PrivateLink');
    await expect(page.locator('#contextHelpBody')).toContainText('This is not front-end PrivateLink');

    const docsLink = drawer.getByRole('link', { name: 'AWS PrivateLink for classic compute' });
    await expect(docsLink).toHaveAttribute('target', '_blank');
    await expect(docsLink).toHaveAttribute('rel', 'noopener noreferrer');
    await expect(docsLink).toHaveAttribute('href', 'https://docs.databricks.com/aws/en/security/network/classic/privatelink');

    await page.keyboard.press('Escape');
    await expect(drawer).not.toBeVisible();
    await expect(trigger).toBeFocused();
    await expect(projectPrefix).toHaveValue('help-check');
  });

  test('uses Azure-specific help for networking choices', async ({ page }) => {
    await FormHelpers.selectProvider(page, 'azure');

    await page.locator('[data-help-topic="network-mode"]').click();
    await expect(page.locator('#contextHelpTitle')).toHaveText('New or existing VNet');
    await expect(page.locator('#contextHelpBody')).toContainText('delegated Databricks subnets');
    await expect(page.locator('#contextHelpBody').getByRole('link', {
      name: 'Deploy Azure Databricks in a customer-managed VNet'
    })).toHaveAttribute('href', 'https://learn.microsoft.com/en-us/azure/databricks/security/network/classic/vnet-inject');

    await page.keyboard.press('Escape');
    await page.locator('[data-help-topic="nat-gateway"]').first().click();
    await expect(page.locator('#contextHelpTitle')).toHaveText('NAT gateway mode');
    await expect(page.locator('#contextHelpBody')).toContainText('general outbound internet access');
  });

  test('shows GCP identity and subnet guidance on mobile in light mode', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await FormHelpers.selectProvider(page, 'gcp');
    await page.evaluate(() => {
      document.documentElement.setAttribute('data-theme', 'light');
      localStorage.setItem('theme', 'light');
    });

    await page.locator('[data-help-topic="gcp-service-account"]').click();
    const drawer = page.locator('#contextHelpDrawer');
    await expect(drawer).toBeVisible();
    await expect(page.locator('#contextHelpProvider')).toHaveText('GCP guidance');
    await expect(page.locator('#contextHelpTitle')).toHaveText('Google service account');
    await expect(page.locator('#contextHelpBody')).toContainText('Service Account Token Creator');

    const dimensions = await drawer.evaluate(element => ({
      width: element.getBoundingClientRect().width,
      viewport: window.innerWidth,
      background: getComputedStyle(element).backgroundColor
    }));
    expect(dimensions.width).toBeLessThan(dimensions.viewport);
    expect(dimensions.width).toBeGreaterThan(300);
    expect(dimensions.background).not.toBe('rgba(0, 0, 0, 0)');

    await page.keyboard.press('Escape');
    await page.locator('[data-help-topic="subnet-sizing"]').click();
    await expect(page.locator('#contextHelpTitle')).toHaveText('Databricks subnet CIDR');
    await expect(page.locator('#contextHelpBody')).toContainText('Cloud NAT');
  });

  test('shows AWS catalog creation guidance with S3 prerequisites', async ({ page }) => {
    await FormHelpers.selectProvider(page, 'aws');

    const trigger = page.locator('[data-help-topic="catalog-creation"]');
    await trigger.click();

    const drawer = page.locator('#contextHelpDrawer');
    await expect(drawer).toBeVisible();
    await expect(page.locator('#contextHelpProvider')).toHaveText('AWS guidance');
    await expect(page.locator('#contextHelpTitle')).toHaveText('Catalog creation');
    const body = page.locator('#contextHelpBody');
    await expect(body).toContainText('Terraform also creates the S3 bucket and IAM role');
    await expect(body).toContainText('create the IAM role and policy, attach the policy to the role');
    await expect(body).not.toContainText('dots');

    const docsLink = drawer.getByRole('link', { name: 'Create a storage credential and external location for S3' });
    await expect(docsLink).toHaveAttribute('href', 'https://docs.databricks.com/aws/en/connect/unity-catalog/cloud-storage/s3/s3-external-location-manual');
    await expect(docsLink).toHaveAttribute('target', '_blank');
    await expect(docsLink).toHaveAttribute('rel', 'noopener noreferrer');

    await page.keyboard.press('Escape');
    await expect(drawer).not.toBeVisible();
    await expect(trigger).toBeFocused();

    // The help icon stays available when catalog creation is turned off.
    await page.locator('#create-catalog').uncheck();
    await expect(page.locator('#catalog-creation-fields')).toBeHidden();
    await expect(trigger).toBeVisible();
  });

  test('shows Azure catalog creation guidance with ADLS prerequisites', async ({ page }) => {
    await FormHelpers.selectProvider(page, 'azure');

    const trigger = page.locator('[data-help-topic="catalog-creation"]');
    await trigger.click();

    const drawer = page.locator('#contextHelpDrawer');
    await expect(drawer).toBeVisible();
    await expect(page.locator('#contextHelpProvider')).toHaveText('Azure guidance');
    await expect(page.locator('#contextHelpTitle')).toHaveText('Catalog creation');
    const body = page.locator('#contextHelpBody');
    await expect(body).toContainText('The storage account and container do not need to be created in advance');
    await expect(body).toContainText('hierarchical namespace');
    // Matches the generated README: subscription-scope Contributor plus role-assignment permission.
    await expect(body).toContainText('Contributor at subscription scope plus permission to create role assignments');
    await expect(body).not.toContainText('User Access Administrator on the storage account');

    const docsLink = drawer.getByRole('link', { name: 'Connect to an ADLS Gen2 external location' });
    await expect(docsLink).toHaveAttribute('href', 'https://learn.microsoft.com/en-us/azure/databricks/connect/unity-catalog/cloud-storage/external-locations-adls');
    await expect(docsLink).toHaveAttribute('target', '_blank');
    await expect(docsLink).toHaveAttribute('rel', 'noopener noreferrer');

    await page.keyboard.press('Escape');
    await expect(drawer).not.toBeVisible();
    await expect(trigger).toBeFocused();

    // The help icon stays available when catalog creation is turned off.
    await page.locator('#create-catalog').uncheck();
    await expect(page.locator('#catalog-creation-fields')).toBeHidden();
    await expect(trigger).toBeVisible();
  });

  test('does not show catalog creation help for GCP', async ({ page }) => {
    await FormHelpers.selectProvider(page, 'gcp');
    await expect(page.locator('[data-help-topic="metastore"]')).toBeVisible();
    await expect(page.locator('[data-help-topic="catalog-creation"]')).toHaveCount(0);
  });
});
