import assert from 'node:assert/strict';
// eslint-disable-next-line vitest/no-import-node-test
import test from 'node:test';

import {
	buildStoryRailViewModel,
	clampNumberOfStories,
	normalizePinnedIds,
	togglePinnedStory,
	type StoryRecord,
} from '../../src/story-rail/pinning.ts';

function makeStory(
	id: number,
	overrides: Partial< StoryRecord > = {}
): StoryRecord {
	return {
		id,
		status: 'publish',
		date: `2026-12-0${ Math.min( 9, id ) }T10:00:00`,
		link: `https://example.test/?p=${ id }`,
		categories: [ 10 ],
		title: { rendered: `Story ${ id }` },
		...overrides,
	};
}

test( 'clampNumberOfStories enforces 3..8 bounds and defaults to 5', () => {
	assert.equal( clampNumberOfStories( undefined ), 5 );
	assert.equal( clampNumberOfStories( Number.NaN ), 5 );
	assert.equal( clampNumberOfStories( 1 ), 3 );
	assert.equal( clampNumberOfStories( 3 ), 3 );
	assert.equal( clampNumberOfStories( 6 ), 6 );
	assert.equal( clampNumberOfStories( 12 ), 8 );
} );

test( 'normalizePinnedIds deduplicates, filters invalid IDs, and caps at 2', () => {
	assert.deepEqual( normalizePinnedIds( [ 5, 0, -2, 5, 9, 12 ] ), [ 5, 9 ] );
	assert.deepEqual( normalizePinnedIds( undefined ), [] );
} );

test( 'togglePinnedStory blocks a 3rd pin and allows unpinning then re-pinning', () => {
	const first = togglePinnedStory( [], 101 );
	assert.equal( first.limitReached, false );
	assert.deepEqual( first.nextPinnedIds, [ 101 ] );

	const second = togglePinnedStory( first.nextPinnedIds, 102 );
	assert.equal( second.limitReached, false );
	assert.deepEqual( second.nextPinnedIds, [ 101, 102 ] );

	const thirdAttempt = togglePinnedStory( second.nextPinnedIds, 103 );
	assert.equal( thirdAttempt.limitReached, true );
	assert.deepEqual( thirdAttempt.nextPinnedIds, [ 101, 102 ] );

	const unpinned = togglePinnedStory( thirdAttempt.nextPinnedIds, 101 );
	assert.equal( unpinned.limitReached, false );
	assert.deepEqual( unpinned.nextPinnedIds, [ 102 ] );

	const repinned = togglePinnedStory( unpinned.nextPinnedIds, 103 );
	assert.equal( repinned.limitReached, false );
	assert.deepEqual( repinned.nextPinnedIds, [ 102, 103 ] );
} );

test( 'buildStoryRailViewModel places pinned stories first with no duplicates and honors limit', () => {
	const latest = [
		makeStory( 10 ),
		makeStory( 9 ),
		makeStory( 8 ),
		makeStory( 7 ),
		makeStory( 6 ),
	];
	// Story 2 is older (not in latest 5), Story 9 is also in latest 5.
	const olderPinned = makeStory( 2, { date: '2026-01-01T00:00:00' } );

	const vm = buildStoryRailViewModel( {
		categoryId: 10,
		numberOfStories: 4,
		pinnedStoryIds: [ 2, 9 ],
		latestPosts: latest,
		pinnedPosts: [ olderPinned, makeStory( 9 ) ],
		hasResolvedPinnedPosts: true,
	} );

	assert.deepEqual(
		vm.displayedStories.map( ( item ) => ( {
			id: item.post.id,
			isPinned: item.isPinned,
		} ) ),
		[
			{ id: 2, isPinned: true },
			{ id: 9, isPinned: true },
			{ id: 10, isPinned: false },
			{ id: 8, isPinned: false },
		]
	);
	assert.equal( vm.unavailablePins.length, 0 );
} );

test( 'buildStoryRailViewModel skips and flags trashed, unpublished, deleted, and moved pins', () => {
	const latest = [
		makeStory( 10 ),
		makeStory( 11 ),
		makeStory( 12 ),
		makeStory( 13 ),
	];

	const vmTrashedAndDeleted = buildStoryRailViewModel( {
		categoryId: 10,
		numberOfStories: 3,
		pinnedStoryIds: [ 50, 51 ],
		latestPosts: latest,
		pinnedPosts: [ makeStory( 50, { status: 'trash' } ) ],
		hasResolvedPinnedPosts: true,
	} );

	assert.deepEqual(
		vmTrashedAndDeleted.displayedStories.map( ( item ) => item.post.id ),
		[ 10, 11, 12 ]
	);
	assert.deepEqual(
		vmTrashedAndDeleted.unavailablePins.map( ( item ) => ( {
			id: item.id,
			reason: item.reason,
		} ) ),
		[
			{ id: 50, reason: 'trashed' },
			{ id: 51, reason: 'deleted' },
		]
	);

	const vmDraftAndWrongCategory = buildStoryRailViewModel( {
		categoryId: 10,
		numberOfStories: 3,
		pinnedStoryIds: [ 60, 61 ],
		latestPosts: latest,
		pinnedPosts: [
			makeStory( 60, { status: 'draft' } ),
			makeStory( 61, { status: 'publish', categories: [ 99 ] } ),
		],
		hasResolvedPinnedPosts: true,
	} );

	assert.deepEqual(
		vmDraftAndWrongCategory.unavailablePins.map( ( item ) => ( {
			id: item.id,
			reason: item.reason,
		} ) ),
		[
			{ id: 60, reason: 'unpublished' },
			{ id: 61, reason: 'category-mismatch' },
		]
	);
} );

test( 'buildStoryRailViewModel does not flag missing pins before pinnedPosts resolve', () => {
	const vm = buildStoryRailViewModel( {
		categoryId: 10,
		numberOfStories: 3,
		pinnedStoryIds: [ 50 ],
		latestPosts: [ makeStory( 1 ), makeStory( 2 ), makeStory( 3 ) ],
		pinnedPosts: [],
		hasResolvedPinnedPosts: false,
	} );

	assert.equal( vm.unavailablePins.length, 0 );
	assert.deepEqual(
		vm.displayedStories.map( ( item ) => item.post.id ),
		[ 1, 2, 3 ]
	);
} );
