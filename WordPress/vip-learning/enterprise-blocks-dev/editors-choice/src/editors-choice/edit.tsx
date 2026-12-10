/**
 * Retrieves the translation of text.
 *
 * @see https://developer.wordpress.org/block-editor/reference-guides/packages/packages-i18n/
 */
import { __ } from '@wordpress/i18n';
/**
 * React hook that is used to mark the block wrapper element.
 * It provides all the necessary props like the class name.
 *
 * @see https://developer.wordpress.org/block-editor/reference-guides/packages/packages-block-editor/#useblockprops
 */
import { InspectorControls, useBlockProps } from '@wordpress/block-editor';

/*
 * Lets webpack process CSS, SASS or SCSS files referenced in JavaScript files.
 * Those files can contain any CSS code that gets applied to the editor.
 *
 * @see https://www.npmjs.com/package/@wordpress/components
 */

import { CheckboxControl, PanelBody } from '@wordpress/components';

import { useEntityRecords, type Post } from '@wordpress/core-data';

/**
 * Lets webpack process CSS, SASS or SCSS files referenced in JavaScript files.
 * Those files can contain any CSS code that gets applied to the editor.
 *
 * @see https://www.npmjs.com/package/@wordpress/scripts#using-css
 */
import './editor.scss';
import { useState } from '@wordpress/element';

/**
 * The edit function describes the structure of your block in the context of the
 * editor. This represents what the editor will render when the block is used.
 *
 * @see https://developer.wordpress.org/block-editor/reference-guides/block-api/block-edit-save/#edit
 *
 * @return Element to render.
 */
export default function Edit() {

	type selectedPosts = {
		id: number;
	};

	const { records: posts = [], isResolving: isPostsResolving } = useEntityRecords<Post>( 'postType', 'post' );

	const blockProps = useBlockProps();

	const [ selectedPosts, setSelectedPosts ] = useState<selectedPosts[]>([]);

	const handlePostSelection = ( post: Post ) => {
		if ( selectedPosts.some( ( selectedPost ) => selectedPost.id === post.id ) ) {
			setSelectedPosts( selectedPosts.filter( ( selectedPost ) => selectedPost.id !== post.id ) );
		} else {
			setSelectedPosts( [ ...selectedPosts, post ] );
		}
	};

	if ( isPostsResolving ) {
		return "Loading...";
	}

	return (
		<>
			<InspectorControls>
				<PanelBody title={ __( 'Editors Choice Settings', 'editors-choice' ) }>
					{ (posts ?? []).map( ( post ) => (
						<CheckboxControl
							key={ post.id }
							label={ post.title.rendered }
							checked={ selectedPosts.some( ( selectedPost ) => selectedPost.id === post.id ) }
							onChange={ () => handlePostSelection( post ) }
						/>
					) ) }
				</PanelBody>
			</InspectorControls>
			<div { ...blockProps }>
				{
					(selectedPosts ?? []).map( ( post ) => (
						<p key={ post.id }>
							{ posts ? posts.find( ( p ) => p.id === post.id )?.title.rendered : '' }
						</p>
					) )
				}
			</div>
		</>
	);
}
