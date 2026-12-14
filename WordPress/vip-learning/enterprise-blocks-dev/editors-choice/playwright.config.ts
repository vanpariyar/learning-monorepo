import path from 'node:path';
import { defineConfig, devices } from '@playwright/test';

const hasExternalBaseUrl = Boolean( process.env.WP_BASE_URL );
process.env.WP_BASE_URL ??= 'http://127.0.0.1:9400';
process.env.WP_ARTIFACTS_PATH ??= path.join( process.cwd(), 'artifacts' );
process.env.STORAGE_STATE_PATH ??= path.join(
	process.env.WP_ARTIFACTS_PATH,
	'storage-states/admin.json'
);

const baseUrl = new URL( process.env.WP_BASE_URL );

export default defineConfig( {
	testDir: './tests/e2e',
	workers: 1,
	retries: process.env.CI ? 2 : 0,
	timeout: 100_000,
	outputDir: path.join( process.env.WP_ARTIFACTS_PATH, 'test-results' ),
	globalSetup: path.resolve(
		process.cwd(),
		'node_modules/@wordpress/scripts/config/playwright/global-setup.js'
	),
	use: {
		baseURL: baseUrl.href,
		headless: true,
		viewport: { width: 1280, height: 800 },
		ignoreHTTPSErrors: true,
		locale: 'en-US',
		storageState: process.env.STORAGE_STATE_PATH,
		actionTimeout: 10_000,
		trace: 'retain-on-failure',
		screenshot: 'only-on-failure',
	},
	webServer: hasExternalBaseUrl
		? undefined
		: {
				command:
					'npx @wp-playground/cli start --port=9400 --skip-browser --quiet --login=false',
				url: new URL( '/wp-json/', baseUrl ).href,
				timeout: 120_000,
				reuseExistingServer: ! process.env.CI,
		  },
	projects: [
		{
			name: 'chromium',
			use: { ...devices[ 'Desktop Chrome' ] },
		},
	],
} );
