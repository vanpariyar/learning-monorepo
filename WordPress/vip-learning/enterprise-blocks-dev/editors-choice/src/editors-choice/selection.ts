export const MAX_SELECTED_POSTS = 3;
export const LATEST_POSTS_COUNT = 10;

export function normalizeSelectedPosts(
	selectedIds: readonly number[] | undefined,
	maxSelections: number = MAX_SELECTED_POSTS
): number[] {
	if ( ! Array.isArray( selectedIds ) ) {
		return [];
	}

	const uniqueValidIds: number[] = [];
	for ( const id of selectedIds ) {
		if (
			Number.isInteger( id ) &&
			id > 0 &&
			! uniqueValidIds.includes( id )
		) {
			uniqueValidIds.push( id );
			if ( uniqueValidIds.length >= maxSelections ) {
				break;
			}
		}
	}

	return uniqueValidIds;
}

export function togglePostSelection(
	selectedIds: readonly number[],
	postId: number,
	maxSelections: number = MAX_SELECTED_POSTS
): number[] {
	const normalized = normalizeSelectedPosts( selectedIds, maxSelections );

	if ( normalized.includes( postId ) ) {
		return normalized.filter( ( id ) => id !== postId );
	}

	if ( normalized.length >= maxSelections ) {
		return normalized;
	}

	return [ ...normalized, postId ];
}
