import { __, sprintf } from '@wordpress/i18n';
import { InspectorControls, useBlockProps } from '@wordpress/block-editor';
import type { BlockEditProps } from '@wordpress/blocks';
import {
	Button,
	CheckboxControl,
	Notice,
	PanelBody,
	Placeholder,
	RangeControl,
	SelectControl,
	Spinner,
	ToggleControl,
} from '@wordpress/components';
import { useInstanceId } from '@wordpress/compose';
import { useEntityRecords } from '@wordpress/core-data';
import { dateI18n, getSettings as getDateSettings } from '@wordpress/date';
import { useEffect, useMemo, useState } from '@wordpress/element';
import { decodeEntities } from '@wordpress/html-entities';

import {
	buildStoryRailViewModel,
	clampNumberOfStories,
	MAX_PINNED_STORIES,
	MAX_STORIES,
	MIN_STORIES,
	normalizePinnedIds,
	togglePinnedStory,
	type StoryRecord,
	type UnavailablePinnedStory,
} from './pinning';

import './editor.scss';

export type StoryRailAttributes = {
	categoryId: number;
	numberOfStories: number;
	showPublishDate: boolean;
	pinnedStoryIds: number[];
};

interface CategoryTerm {
	id: number;
	name: string;
	slug: string;
	count: number;
}

const PINNED_STATUS_QUERY = [
	'publish',
	'draft',
	'pending',
	'future',
	'private',
	'trash',
];

function formatUnavailableReason( item: UnavailablePinnedStory ): string {
	const title = decodeEntities( item.title );

	switch ( item.reason ) {
		case 'trashed':
			return sprintf(
				/* translators: %s: story title */
				__(
					'"%s" was moved to the trash and is skipped on the frontend.',
					'story-rail'
				),
				title
			);
		case 'unpublished':
			return sprintf(
				/* translators: 1: story title, 2: post status */
				__(
					'"%1$s" is currently %2$s (not published) and is skipped on the frontend.',
					'story-rail'
				),
				title,
				item.status || __( 'unpublished', 'story-rail' )
			);
		case 'category-mismatch':
			return sprintf(
				/* translators: %s: story title */
				__(
					'"%s" is no longer in the selected category and is skipped on the frontend.',
					'story-rail'
				),
				title
			);
		case 'deleted':
		default:
			return sprintf(
				/* translators: %s: story identifier */
				__(
					'Pinned story %s no longer exists and is skipped on the frontend.',
					'story-rail'
				),
				title
			);
	}
}

export default function Edit( {
	attributes,
	setAttributes,
}: BlockEditProps< StoryRailAttributes > ) {
	const {
		categoryId = 0,
		numberOfStories = 5,
		showPublishDate = false,
		pinnedStoryIds = [],
	} = attributes;

	const [ pinLimitNotice, setPinLimitNotice ] = useState< string >( '' );
	const headingId = useInstanceId( Edit, 'story-rail-heading' );
	const pinItemPrefix = useInstanceId( Edit, 'story-rail-pin-item' );

	const clampedCount = clampNumberOfStories( numberOfStories );
	const normalizedPins = useMemo(
		() => normalizePinnedIds( pinnedStoryIds ),
		[ pinnedStoryIds ]
	);

	// Clear stale limit notice when fewer than MAX_PINNED_STORIES are pinned.
	useEffect( () => {
		if ( normalizedPins.length < MAX_PINNED_STORIES && pinLimitNotice ) {
			setPinLimitNotice( '' );
		}
	}, [ normalizedPins.length, pinLimitNotice ] );

	const categoryQueryArgs = useMemo(
		() => ( {
			per_page: 100,
			hide_empty: false,
			orderby: 'name',
			order: 'asc',
		} ),
		[]
	);

	const latestQueryArgs = useMemo(
		() => ( {
			per_page: clampedCount,
			categories: [ categoryId ],
			status: 'publish',
			orderby: 'date',
			order: 'desc',
		} ),
		[ categoryId, clampedCount ]
	);

	const shouldFetchPinned = categoryId > 0 && normalizedPins.length > 0;
	const pinnedQueryArgs = useMemo(
		() => ( {
			include: normalizedPins,
			per_page: normalizedPins.length,
			status: PINNED_STATUS_QUERY,
			orderby: 'include',
		} ),
		[ normalizedPins ]
	);

	const { records: categoryRecords, isResolving: isResolvingCategories } =
		useEntityRecords< CategoryTerm >(
			'taxonomy',
			'category',
			categoryQueryArgs
		);

	const { records: latestRecords, isResolving: isResolvingLatest } =
		useEntityRecords< StoryRecord >( 'postType', 'post', latestQueryArgs, {
			enabled: categoryId > 0,
		} );

	const { records: pinnedRecords, hasResolved: hasResolvedPinnedQuery } =
		useEntityRecords< StoryRecord >( 'postType', 'post', pinnedQueryArgs, {
			enabled: shouldFetchPinned,
		} );

	const categories = useMemo(
		() => categoryRecords ?? [],
		[ categoryRecords ]
	);
	const latestPosts = useMemo( () => latestRecords ?? [], [ latestRecords ] );
	const pinnedPosts = useMemo( () => pinnedRecords ?? [], [ pinnedRecords ] );
	const hasResolvedPinned = ! shouldFetchPinned || hasResolvedPinnedQuery;

	const categoryOptions = useMemo( () => {
		const base: Array< { label: string; value: string } > = [
			{
				label: isResolvingCategories
					? __( 'Loading categories…', 'story-rail' )
					: __( '— Select a category —', 'story-rail' ),
				value: '0',
			},
		];

		for ( const cat of categories ) {
			base.push( {
				label: decodeEntities( cat.name ),
				value: String( cat.id ),
			} );
		}

		return base;
	}, [ categories, isResolvingCategories ] );

	const selectedCategory = useMemo(
		() => categories.find( ( cat ) => cat.id === categoryId ),
		[ categories, categoryId ]
	);

	const { displayedStories, sidebarCandidates, unavailablePins } = useMemo(
		() =>
			buildStoryRailViewModel( {
				categoryId,
				numberOfStories: clampedCount,
				pinnedStoryIds: normalizedPins,
				latestPosts,
				pinnedPosts,
				hasResolvedPinnedPosts: hasResolvedPinned,
			} ),
		[
			categoryId,
			clampedCount,
			normalizedPins,
			latestPosts,
			pinnedPosts,
			hasResolvedPinned,
		]
	);

	const dateFormat = getDateSettings().formats.date || 'F j, Y';

	const handleCategoryChange = ( nextValue: string ) => {
		const nextId = Number.parseInt( nextValue, 10 ) || 0;
		setPinLimitNotice( '' );
		setAttributes( {
			categoryId: nextId,
			pinnedStoryIds: [],
		} );
	};

	const handleTogglePin = ( storyId: number ) => {
		const result = togglePinnedStory(
			normalizedPins,
			storyId,
			MAX_PINNED_STORIES
		);

		if ( result.limitReached ) {
			setPinLimitNotice(
				sprintf(
					/* translators: %d: maximum number of pinned stories */
					__(
						'You can pin up to %d stories. Unpin a story before pinning another.',
						'story-rail'
					),
					MAX_PINNED_STORIES
				)
			);
			return;
		}

		setPinLimitNotice( '' );
		setAttributes( { pinnedStoryIds: result.nextPinnedIds } );
	};

	const handleRemoveUnavailablePin = ( storyId: number ) => {
		setPinLimitNotice( '' );
		setAttributes( {
			pinnedStoryIds: normalizedPins.filter( ( id ) => id !== storyId ),
		} );
	};

	const blockProps = useBlockProps( {
		className: 'story-rail',
	} );

	const categoryTitle = selectedCategory
		? decodeEntities( selectedCategory.name )
		: __( 'Story Rail', 'story-rail' );

	const renderSidebarPinControls = () => {
		if ( isResolvingLatest && sidebarCandidates.length === 0 ) {
			return <Spinner />;
		}

		if ( sidebarCandidates.length === 0 ) {
			return (
				<p className="story-rail-editor__empty-note">
					{ __(
						'No published stories in this category yet.',
						'story-rail'
					) }
				</p>
			);
		}

		return (
			<div className="story-rail-editor__pins">
				{ sidebarCandidates.map( ( { post, isPinned } ) => {
					const title = decodeEntities(
						post.title?.rendered || __( '(no title)', 'story-rail' )
					);
					const titleId = `${ pinItemPrefix }-${ post.id }`;

					return (
						<div
							key={ post.id }
							className="story-rail-editor__pin-item"
						>
							<div
								id={ titleId }
								className="story-rail-editor__pin-title"
							>
								{ title }
							</div>
							<CheckboxControl
								label={ __( 'Pin to top', 'story-rail' ) }
								checked={ isPinned }
								aria-describedby={ titleId }
								onChange={ () => handleTogglePin( post.id ) }
							/>
						</div>
					);
				} ) }
			</div>
		);
	};

	const renderPreviewContent = () => {
		if ( isResolvingLatest && displayedStories.length === 0 ) {
			return (
				<div className="story-rail__loading">
					<Spinner />
					<span>{ __( 'Loading stories…', 'story-rail' ) }</span>
				</div>
			);
		}

		if ( displayedStories.length === 0 ) {
			return (
				<p className="story-rail__empty">
					{ __(
						'No published stories found in this category.',
						'story-rail'
					) }
				</p>
			);
		}

		return (
			<ol className="story-rail__list">
				{ displayedStories.map( ( { post, isPinned } ) => {
					const title = decodeEntities(
						post.title?.rendered || __( '(no title)', 'story-rail' )
					);

					return (
						<li
							key={ post.id }
							className={ `story-rail__item${
								isPinned ? ' story-rail__item--pinned' : ''
							}` }
						>
							<div className="story-rail__item-main">
								{ isPinned && (
									<span className="story-rail__badge">
										{ __( 'Pinned', 'story-rail' ) }
									</span>
								) }
								<a
									className="story-rail__link"
									href={ post.link || '#' }
									onClick={ ( event ) =>
										event.preventDefault()
									}
								>
									{ title }
								</a>
							</div>
							{ showPublishDate && post.date && (
								<time
									className="story-rail__date"
									dateTime={ post.date }
								>
									{ dateI18n( dateFormat, post.date ) }
								</time>
							) }
						</li>
					);
				} ) }
			</ol>
		);
	};

	return (
		<>
			<InspectorControls>
				<PanelBody
					title={ __( 'Story Rail Settings', 'story-rail' ) }
					initialOpen={ true }
				>
					<SelectControl
						label={ __( 'Category', 'story-rail' ) }
						value={ String( categoryId ) }
						options={ categoryOptions }
						onChange={ handleCategoryChange }
					/>
					<RangeControl
						label={ __( 'Number of stories', 'story-rail' ) }
						value={ clampedCount }
						onChange={ ( next ) =>
							setAttributes( {
								numberOfStories: clampNumberOfStories( next ),
							} )
						}
						min={ MIN_STORIES }
						max={ MAX_STORIES }
					/>
					<ToggleControl
						label={ __( 'Show publish date', 'story-rail' ) }
						checked={ showPublishDate }
						onChange={ ( next ) =>
							setAttributes( { showPublishDate: next } )
						}
					/>
				</PanelBody>

				{ categoryId > 0 && (
					<PanelBody
						title={ __( 'Pinned Stories', 'story-rail' ) }
						initialOpen={ true }
					>
						<p className="story-rail-editor__pin-summary">
							{ sprintf(
								/* translators: 1: current pinned count, 2: maximum pinned count */
								__(
									'%1$d of %2$d stories pinned',
									'story-rail'
								),
								normalizedPins.length,
								MAX_PINNED_STORIES
							) }
						</p>

						{ pinLimitNotice && (
							<Notice
								status="warning"
								onRemove={ () => setPinLimitNotice( '' ) }
								className="story-rail-editor__notice"
							>
								{ pinLimitNotice }
							</Notice>
						) }

						{ unavailablePins.length > 0 && (
							<Notice
								status="warning"
								isDismissible={ false }
								className="story-rail-editor__notice"
							>
								<ul className="story-rail-editor__problem-list">
									{ unavailablePins.map( ( item ) => (
										<li key={ item.id }>
											<span>
												{ formatUnavailableReason(
													item
												) }
											</span>{ ' ' }
											<Button
												variant="link"
												isDestructive
												onClick={ () =>
													handleRemoveUnavailablePin(
														item.id
													)
												}
											>
												{ __( 'Unpin', 'story-rail' ) }
											</Button>
										</li>
									) ) }
								</ul>
							</Notice>
						) }

						{ renderSidebarPinControls() }
					</PanelBody>
				) }
			</InspectorControls>

			{ categoryId <= 0 ? (
				<div { ...blockProps }>
					<Placeholder
						icon="list-view"
						label={ __( 'Story Rail', 'story-rail' ) }
						instructions={ __(
							'Select a newsroom category to display the latest stories and pin up to two stories to the top.',
							'story-rail'
						) }
					>
						<SelectControl
							label={ __( 'Category', 'story-rail' ) }
							value="0"
							options={ categoryOptions }
							onChange={ handleCategoryChange }
						/>
					</Placeholder>
				</div>
			) : (
				<section { ...blockProps } aria-labelledby={ headingId }>
					<header className="story-rail__header">
						<h2 id={ headingId } className="story-rail__heading">
							{ categoryTitle }
						</h2>
						<span className="story-rail__count">
							{ sprintf(
								/* translators: %d: number of displayed stories */
								__( 'Showing up to %d stories', 'story-rail' ),
								clampedCount
							) }
						</span>
					</header>

					{ unavailablePins.length > 0 && (
						<Notice
							status="warning"
							isDismissible={ false }
							className="story-rail-editor__canvas-notice"
						>
							{ unavailablePins
								.map( formatUnavailableReason )
								.join( ' ' ) }
						</Notice>
					) }

					{ renderPreviewContent() }
				</section>
			) }
		</>
	);
}
