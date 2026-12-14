import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
	MAX_SELECTED_POSTS,
	normalizeSelectedPosts,
	togglePostSelection,
} from '../../src/editors-choice/selection.ts';

describe( 'normalizeSelectedPosts', () => {
	it( 'returns an empty array when input is undefined', () => {
		assert.deepEqual( normalizeSelectedPosts( undefined ), [] );
	} );

	it( 'filters out invalid IDs, deduplicates, and caps at max selections', () => {
		assert.deepEqual(
			normalizeSelectedPosts( [ 0, -5, 1.5, 10, 20, 10, 30, 40 ] ),
			[ 10, 20, 30 ]
		);
	} );
} );

describe( 'togglePostSelection', () => {
	it( 'adds a post ID when below the limit', () => {
		assert.deepEqual( togglePostSelection( [], 42 ), [ 42 ] );
		assert.deepEqual( togglePostSelection( [ 1, 2 ], 3 ), [ 1, 2, 3 ] );
	} );

	it( 'removes a post ID when already selected', () => {
		assert.deepEqual( togglePostSelection( [ 1, 2, 3 ], 2 ), [ 1, 3 ] );
	} );

	it( 'does not add more than MAX_SELECTED_POSTS posts', () => {
		assert.equal( MAX_SELECTED_POSTS, 3 );
		assert.deepEqual( togglePostSelection( [ 1, 2, 3 ], 4 ), [ 1, 2, 3 ] );
	} );

	it( 'allows selecting another post after unchecking one of three', () => {
		const afterUncheck = togglePostSelection( [ 1, 2, 3 ], 2 );
		assert.deepEqual( afterUncheck, [ 1, 3 ] );
		assert.deepEqual( togglePostSelection( afterUncheck, 4 ), [ 1, 3, 4 ] );
	} );
} );
