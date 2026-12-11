import { test, expect } from '@wordpress/e2e-test-utils-playwright';

test.describe( 'Editors Choice block', () => {
	const createdPostIds: number[] = [];

	test.afterEach( async ( { requestUtils } ) => {
		while ( createdPostIds.length > 0 ) {
			const id = createdPostIds.pop();
			if ( id ) {
				await requestUtils.rest( {
					method: 'DELETE',
					path: `/wp/v2/posts/${ id }`,
					params: { force: true },
				} );
			}
		}
	} );

	test( 'renders blank in editor and nothing on front end when no posts are selected', async ( {
		admin,
		editor,
		page,
	} ) => {
		await admin.createNewPost();
		await editor.insertBlock( { name: 'learning/editors-choice' } );

		const blockCanvas = editor.canvas.locator(
			'[data-type="learning/editors-choice"]'
		);
		await expect( blockCanvas ).toBeVisible();
		await expect( blockCanvas ).toHaveText( '' );

		const postId = await editor.publishPost();
		expect( postId ).toBeTruthy();
		if ( postId ) {
			createdPostIds.push( postId );
		}

		await page.goto( `/?p=${ postId }` );
		await expect(
			page.locator( '.wp-block-learning-editors-choice' )
		).toHaveCount( 0 );
	} );

	test( 'allows selecting up to 3 posts, persists across reload, renders on front end, and exposes REST field', async ( {
		admin,
		editor,
		page,
		requestUtils,
	} ) => {
		const suffix = Date.now();
		const sampleTitles = [
			`EC Sample Post 1 (${ suffix })`,
			`EC Sample Post 2 (${ suffix })`,
			`EC Sample Post 3 (${ suffix })`,
			`EC Sample Post 4 (${ suffix })`,
		];

		const sampleIds: number[] = [];
		const baseTime = Date.now();
		for ( let i = 0; i < sampleTitles.length; i++ ) {
			const created = await requestUtils.createPost( {
				title: sampleTitles[ i ],
				status: 'publish',
				date_gmt: new Date( baseTime + i * 1000 ).toISOString(),
			} );
			sampleIds.push( created.id );
			createdPostIds.push( created.id );
		}

		await admin.createNewPost();
		await editor.insertBlock( { name: 'learning/editors-choice' } );
		await editor.openDocumentSettingsSidebar();

		for ( const title of sampleTitles.slice( 0, 3 ) ) {
			const checkbox = page.getByRole( 'checkbox', { name: title } );
			await expect( checkbox ).toBeVisible();
			await checkbox.check();
		}

		// 4th checkbox must be disabled once 3 posts are selected.
		const fourthCheckbox = page.getByRole( 'checkbox', {
			name: sampleTitles[ 3 ],
		} );
		await expect( fourthCheckbox ).toBeDisabled();

		const blockCanvas = editor.canvas.locator(
			'[data-type="learning/editors-choice"]'
		);
		for ( const title of sampleTitles.slice( 0, 3 ) ) {
			await expect( blockCanvas ).toContainText( title );
		}

		const hostPostId = await editor.publishPost();
		expect( hostPostId ).toBeTruthy();
		if ( hostPostId ) {
			createdPostIds.push( hostPostId );
		}

		// Reload editor and verify selection persists.
		await page.reload();
		await editor.openDocumentSettingsSidebar();
		await editor.canvas
			.locator( '[data-type="learning/editors-choice"]' )
			.click();

		for ( const title of sampleTitles.slice( 0, 3 ) ) {
			await expect(
				page.getByRole( 'checkbox', { name: title } )
			).toBeChecked();
		}
		await expect(
			page.getByRole( 'checkbox', { name: sampleTitles[ 3 ] } )
		).toBeDisabled();

		// Verify front-end output.
		await page.goto( `/?p=${ hostPostId }` );
		const frontendBlock = page.locator(
			'.wp-block-learning-editors-choice'
		);
		await expect( frontendBlock ).toBeVisible();
		for ( const title of sampleTitles.slice( 0, 3 ) ) {
			await expect( frontendBlock ).toContainText( title );
		}
		await expect( frontendBlock ).not.toContainText( sampleTitles[ 3 ] );

		// Verify REST API custom field.
		const restPost = await requestUtils.rest< {
			editors_choice_post_ids: number[];
		} >( {
			path: `/wp/v2/posts/${ hostPostId }`,
		} );
		expect( restPost.editors_choice_post_ids ).toEqual(
			sampleIds.slice( 0, 3 )
		);
	} );
} );
