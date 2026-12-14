import { __, sprintf } from '@wordpress/i18n';
import type { BlockEditProps } from '@wordpress/blocks';
import { InspectorControls, useBlockProps } from '@wordpress/block-editor';
import { CheckboxControl, PanelBody, Spinner } from '@wordpress/components';
import { useEntityRecords, type Post } from '@wordpress/core-data';
import { decodeEntities } from '@wordpress/html-entities';
import './editor.scss';
import {
	LATEST_POSTS_COUNT,
	MAX_SELECTED_POSTS,
	normalizeSelectedPosts,
	togglePostSelection,
} from './selection';

export interface EditorsChoiceAttributes extends Record< string, unknown > {
	selectedPosts: number[];
}

function getPostTitle( post: Post | undefined, fallbackId: number ): string {
	const rendered = post?.title?.rendered;
	if ( ! rendered ) {
		return post
			? __( '(no title)', 'editors-choice' )
			: sprintf(
					/* translators: %d: post ID */
					__( 'Post #%d', 'editors-choice' ),
					fallbackId
				);
	}
	return decodeEntities( rendered );
}

export default function Edit( {
	attributes,
	setAttributes,
}: BlockEditProps< EditorsChoiceAttributes > ) {
	const selectedPosts = normalizeSelectedPosts( attributes.selectedPosts );
	const isLimitReached = selectedPosts.length >= MAX_SELECTED_POSTS;

	const { records: posts, isResolving: isPostsResolving } =
		useEntityRecords< Post >( 'postType', 'post', {
			per_page: LATEST_POSTS_COUNT,
			orderby: 'date',
			order: 'desc',
			status: 'publish',
		} );

	const blockProps = useBlockProps();

	const handlePostSelection = ( postId: number ) => {
		setAttributes( {
			selectedPosts: togglePostSelection( selectedPosts, postId ),
		} );
	};

	const renderInspectorContent = () => {
		if ( isPostsResolving && ! posts ) {
			return <Spinner />;
		}

		if ( ! posts || posts.length === 0 ) {
			return <p>{ __( 'No recent posts found.', 'editors-choice' ) }</p>;
		}

		return posts.map( ( post ) => {
			const isChecked = selectedPosts.includes( post.id );
			return (
				<CheckboxControl
					key={ post.id }
					__nextHasNoMarginBottom
					label={ getPostTitle( post, post.id ) }
					checked={ isChecked }
					disabled={ ! isChecked && isLimitReached }
					onChange={ () => handlePostSelection( post.id ) }
				/>
			);
		} );
	};

	return (
		<>
			<InspectorControls>
				<PanelBody
					title={ __( 'Editors Choice Settings', 'editors-choice' ) }
				>
					<p className="editors-choice-inspector-help">
						{ sprintf(
							/* translators: 1: maximum number of posts, 2: currently selected count */
							__(
								'Select up to %1$d posts (%2$d/%1$d selected).',
								'editors-choice'
							),
							MAX_SELECTED_POSTS,
							selectedPosts.length
						) }
					</p>
					{ renderInspectorContent() }
				</PanelBody>
			</InspectorControls>
			<div { ...blockProps }>
				{ selectedPosts.length > 0 && (
					<ul className="editors-choice-list">
						{ selectedPosts.map( ( postId ) => {
							const matchedPost = posts?.find(
								( post ) => post.id === postId
							);
							return (
								<li key={ postId }>
									{ getPostTitle( matchedPost, postId ) }
								</li>
							);
						} ) }
					</ul>
				) }
			</div>
		</>
	);
}
