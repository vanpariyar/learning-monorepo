import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const BASE_URL = process.env.WP_BASE_URL || 'http://127.0.0.1:9400';
const ADMIN_USER = process.env.WP_ADMIN_USER || 'admin';
const ADMIN_PASS = process.env.WP_ADMIN_PASS || 'password';

async function runE2E() {
	const browser = await chromium.launch( { headless: true } );
	const context = await browser.newContext();
	const page = await context.newPage();

	const consoleErrors: string[] = [];
	page.on( 'console', ( msg ) => {
		if ( msg.type() === 'error' ) {
			consoleErrors.push( msg.text() );
		}
	} );

	try {
		// 1. Log into wp-admin.
		await page.goto( `${ BASE_URL }/wp-login.php`, {
			waitUntil: 'domcontentloaded',
		} );
		if ( page.url().includes( 'wp-login.php' ) ) {
			await page.fill( '#user_login', ADMIN_USER );
			await page.fill( '#user_pass', ADMIN_PASS );
			await page.click( '#wp-submit' );
			await page.waitForURL( /wp-admin/ );
		}

		// 2. Create a new page in the Block Editor.
		await page.goto( `${ BASE_URL }/wp-admin/post-new.php?post_type=page`, {
			waitUntil: 'networkidle',
		} );

		// Dismiss welcome guide if visible.
		const closeWelcome = page.locator(
			'button[aria-label="Close"], button:has-text("Get started")'
		);
		if ( ( await closeWelcome.count() ) > 0 ) {
			await closeWelcome
				.first()
				.click()
				.catch( () => {} );
		}

		// 3. Insert Story Rail block via block inserter.
		const inserterToggle = page.locator(
			'button[aria-label="Block Inserter"], button[aria-label="Toggle block inserter"]'
		);
		await inserterToggle.first().click();
		await page.fill( 'input[placeholder="Search"]', 'Story Rail' );
		await page.click( 'button:has-text("Story Rail")' );

		// 4. Verify placeholder appears before category selection.
		const placeholder = page.locator(
			'.wp-block-learning-story-rail .components-placeholder'
		);
		await placeholder.waitFor( { state: 'visible', timeout: 10000 } );

		// 5. Select the first real category in the sidebar/placeholder dropdown.
		const categorySelect = placeholder.locator( 'select' );
		const options = await categorySelect.locator( 'option' ).all();
		assert.ok(
			options.length > 1,
			'Expected at least one real WordPress category'
		);
		const firstCategoryValue = await options[ 1 ].getAttribute( 'value' );
		assert.ok( firstCategoryValue, 'Category option should have a value' );
		await categorySelect.selectOption( firstCategoryValue );

		// 6. Verify live story list renders in editor.
		const editorListItems = page.locator(
			'.wp-block-learning-story-rail .story-rail__item'
		);
		await editorListItems.first().waitFor( { state: 'visible' } );

		// 7. Test pinning limit: attempt to pin 3 stories if >= 3 exist.
		const pinCheckboxes = page.locator(
			'.story-rail-editor__pin-item input[type="checkbox"]'
		);
		const checkboxCount = await pinCheckboxes.count();
		if ( checkboxCount >= 3 ) {
			await pinCheckboxes.nth( 0 ).check();
			await pinCheckboxes.nth( 1 ).check();
			await pinCheckboxes.nth( 2 ).check();

			const limitWarning = page.locator(
				'.story-rail-editor__notice:has-text("You can pin up to 2 stories")'
			);
			await limitWarning.waitFor( { state: 'visible' } );
			assert.equal(
				await pinCheckboxes.nth( 2 ).isChecked(),
				false,
				'Third pin attempt must stay unchecked'
			);
		}

		// 8. Publish the page and open the frontend view.
		await page.click( 'button:has-text("Publish")' );
		const confirmPublish = page.locator(
			'.editor-post-publish-panel button:has-text("Publish")'
		);
		if ( ( await confirmPublish.count() ) > 0 ) {
			await confirmPublish.click();
		}

		const viewPageLink = page.locator( 'a:has-text("View Page")' );
		await viewPageLink.first().waitFor( { state: 'visible' } );
		const frontendUrl = await viewPageLink.first().getAttribute( 'href' );
		if ( ! frontendUrl ) {
			throw new Error( 'Published page URL should exist' );
		}

		// Extract post ID from editor URL (?post=123) and check REST endpoint.
		const postIdMatch = page.url().match( /[?&]post=(\d+)/ );
		if ( postIdMatch ) {
			const restRes = await page.request.get(
				`${ BASE_URL }/wp-json/story-rail/v1/posts/${ postIdMatch[ 1 ] }/pinned`
			);
			assert.equal( restRes.status(), 200 );
			const restJson = await restRes.json();
			assert.ok( Array.isArray( restJson.pinned_story_ids ) );
		}

		// 9. Verify frontend landmark, links, and zero console errors.
		await page.goto( frontendUrl, { waitUntil: 'networkidle' } );
		const section = page.locator( 'section.wp-block-learning-story-rail' );
		await section.waitFor( { state: 'visible' } );
		const ariaLabelledBy = await section.getAttribute( 'aria-labelledby' );
		assert.ok(
			ariaLabelledBy,
			'Frontend landmark must have aria-labelledby'
		);

		assert.equal(
			consoleErrors.length,
			0,
			`Unexpected console errors: ${ consoleErrors.join( '; ' ) }`
		);
	} finally {
		await browser.close();
	}
}

runE2E().catch( ( err ) => {
	process.stderr.write(
		`${ err instanceof Error ? err.stack : String( err ) }\n`
	);
	process.exit( 1 );
} );
