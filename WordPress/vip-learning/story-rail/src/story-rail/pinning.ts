export const MAX_PINNED_STORIES = 2;
export const MIN_STORIES = 3;
export const MAX_STORIES = 8;
export const DEFAULT_STORIES = 5;

export interface StoryRecord {
	id: number;
	status: string;
	date: string;
	link: string;
	categories?: number[];
	title?: {
		rendered?: string;
		raw?: string;
	};
}

export interface DisplayedStory {
	post: StoryRecord;
	isPinned: boolean;
}

export type UnavailablePinReason =
	'deleted' | 'trashed' | 'unpublished' | 'category-mismatch';

export interface UnavailablePinnedStory {
	id: number;
	title: string;
	reason: UnavailablePinReason;
	status?: string;
}

export interface TogglePinResult {
	nextPinnedIds: number[];
	limitReached: boolean;
}

export interface StoryRailViewModel {
	displayedStories: DisplayedStory[];
	sidebarCandidates: DisplayedStory[];
	unavailablePins: UnavailablePinnedStory[];
}

export function clampNumberOfStories( value: number | undefined ): number {
	if ( typeof value !== 'number' || Number.isNaN( value ) ) {
		return DEFAULT_STORIES;
	}
	return Math.min(
		MAX_STORIES,
		Math.max( MIN_STORIES, Math.round( value ) )
	);
}

export function normalizePinnedIds(
	pinnedIds: readonly number[] | undefined,
	maxPins: number = MAX_PINNED_STORIES
): number[] {
	if ( ! Array.isArray( pinnedIds ) ) {
		return [];
	}

	const unique: number[] = [];
	for ( const rawId of pinnedIds ) {
		const id = Number( rawId );
		if ( Number.isInteger( id ) && id > 0 && ! unique.includes( id ) ) {
			unique.push( id );
			if ( unique.length >= maxPins ) {
				break;
			}
		}
	}
	return unique;
}

export function togglePinnedStory(
	pinnedIds: readonly number[] | undefined,
	storyId: number,
	maxPins: number = MAX_PINNED_STORIES
): TogglePinResult {
	const current = normalizePinnedIds( pinnedIds, maxPins );

	if ( ! Number.isInteger( storyId ) || storyId <= 0 ) {
		return { nextPinnedIds: current, limitReached: false };
	}

	if ( current.includes( storyId ) ) {
		return {
			nextPinnedIds: current.filter( ( id ) => id !== storyId ),
			limitReached: false,
		};
	}

	if ( current.length >= maxPins ) {
		return {
			nextPinnedIds: current,
			limitReached: true,
		};
	}

	return {
		nextPinnedIds: [ ...current, storyId ],
		limitReached: false,
	};
}

function getRawTitle( post: StoryRecord | undefined, id: number ): string {
	const rendered = post?.title?.rendered?.trim();
	if ( rendered ) {
		return rendered;
	}
	const raw = post?.title?.raw?.trim();
	if ( raw ) {
		return raw;
	}
	return `#${ id }`;
}

function isPostEligibleForCategory(
	post: StoryRecord,
	categoryId: number
): boolean {
	if ( categoryId <= 0 ) {
		return false;
	}
	if ( ! Array.isArray( post.categories ) ) {
		// If categories field was not populated, do not falsely reject a latest post from the category query.
		return true;
	}
	return post.categories.includes( categoryId );
}

export function buildStoryRailViewModel( params: {
	categoryId: number;
	numberOfStories: number;
	pinnedStoryIds: readonly number[];
	latestPosts: readonly StoryRecord[];
	pinnedPosts: readonly StoryRecord[];
	hasResolvedPinnedPosts: boolean;
} ): StoryRailViewModel {
	const {
		categoryId,
		numberOfStories,
		pinnedStoryIds,
		latestPosts,
		pinnedPosts,
		hasResolvedPinnedPosts,
	} = params;

	if ( categoryId <= 0 ) {
		return {
			displayedStories: [],
			sidebarCandidates: [],
			unavailablePins: [],
		};
	}

	const limit = clampNumberOfStories( numberOfStories );
	const normalizedPins = normalizePinnedIds( pinnedStoryIds );

	const postsById = new Map< number, StoryRecord >();
	for ( const post of latestPosts ) {
		postsById.set( post.id, post );
	}
	for ( const post of pinnedPosts ) {
		postsById.set( post.id, post );
	}

	const validPinned: DisplayedStory[] = [];
	const unavailablePins: UnavailablePinnedStory[] = [];
	const usedIds = new Set< number >();

	for ( const pinId of normalizedPins ) {
		const post = postsById.get( pinId );

		if ( ! post ) {
			if ( hasResolvedPinnedPosts ) {
				unavailablePins.push( {
					id: pinId,
					title: `#${ pinId }`,
					reason: 'deleted',
				} );
			}
			continue;
		}

		if ( post.status === 'trash' ) {
			unavailablePins.push( {
				id: pinId,
				title: getRawTitle( post, pinId ),
				reason: 'trashed',
				status: post.status,
			} );
			continue;
		}

		if ( post.status !== 'publish' ) {
			unavailablePins.push( {
				id: pinId,
				title: getRawTitle( post, pinId ),
				reason: 'unpublished',
				status: post.status,
			} );
			continue;
		}

		if ( ! isPostEligibleForCategory( post, categoryId ) ) {
			unavailablePins.push( {
				id: pinId,
				title: getRawTitle( post, pinId ),
				reason: 'category-mismatch',
				status: post.status,
			} );
			continue;
		}

		usedIds.add( post.id );
		validPinned.push( { post, isPinned: true } );
	}

	const latestAdditions: DisplayedStory[] = [];
	for ( const post of latestPosts ) {
		if ( post.status !== 'publish' || usedIds.has( post.id ) ) {
			continue;
		}
		usedIds.add( post.id );
		latestAdditions.push( { post, isPinned: false } );
	}

	const sidebarCandidates = [ ...validPinned, ...latestAdditions ].slice(
		0,
		limit
	);

	return {
		displayedStories: sidebarCandidates,
		sidebarCandidates,
		unavailablePins,
	};
}
