<?php
/**
 * Plugin Name:       Editors Choice
 * Description:       This Blocks let editors choice their own post to display in frontend.
 * Version:           0.1.0
 * Requires at least: 6.8
 * Requires PHP:      7.4
 * Author:            The WordPress Contributors
 * License:           GPL-2.0-or-later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       editors-choice
 *
 * @package Learning
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit; // Exit if accessed directly.
}
/**
 * Registers the block(s) metadata from the `blocks-manifest.php` and registers the block type(s)
 * based on the registered block metadata. Behind the scenes, it registers also all assets so they can be enqueued
 * through the block editor in the corresponding context.
 *
 * @see https://make.wordpress.org/core/2025/03/13/more-efficient-block-type-registration-in-6-8/
 * @see https://make.wordpress.org/core/2024/10/17/new-block-type-registration-apis-to-improve-performance-in-wordpress-6-7/
 */
function learning_editors_choice_block_init() {
	wp_register_block_types_from_metadata_collection( __DIR__ . '/build', __DIR__ . '/build/blocks-manifest.php' );
}
add_action( 'init', 'learning_editors_choice_block_init' );

/**
 * Extracts selected post IDs from Editors Choice blocks in parsed block trees.
 *
 * @param array $blocks Parsed blocks returned by parse_blocks().
 * @return int[] Deduplicated list of selected post IDs.
 */
function learning_editors_choice_extract_post_ids( array $blocks ) {
	$ids = array();

	foreach ( $blocks as $block ) {
		if ( 'learning/editors-choice' === ( $block['blockName'] ?? '' ) ) {
			$raw_ids = $block['attrs']['selectedPosts'] ?? array();
			if ( is_array( $raw_ids ) ) {
				foreach ( $raw_ids as $raw_id ) {
					$id = filter_var( $raw_id, FILTER_VALIDATE_INT );
					if ( false !== $id && $id > 0 ) {
						$ids[] = $id;
					}
				}
			}
		}

		if ( ! empty( $block['innerBlocks'] ) && is_array( $block['innerBlocks'] ) ) {
			$ids = array_merge( $ids, learning_editors_choice_extract_post_ids( $block['innerBlocks'] ) );
		}
	}

	return array_values( array_unique( $ids ) );
}

/**
 * Exposes selected post IDs on the REST API post endpoint.
 */
function learning_editors_choice_register_rest_field() {
	register_rest_field(
		array( 'post', 'page' ),
		'editors_choice_post_ids',
		array(
			'get_callback' => function ( $post_data ) {
				$post_id = isset( $post_data['id'] ) ? absint( $post_data['id'] ) : 0;
				$post    = $post_id ? get_post( $post_id ) : null;
				if ( ! $post ) {
					return array();
				}

				return learning_editors_choice_extract_post_ids( parse_blocks( $post->post_content ) );
			},
			'schema'       => array(
				'description' => __( 'Selected post IDs from Editors Choice blocks.', 'editors-choice' ),
				'type'        => 'array',
				'items'       => array(
					'type' => 'integer',
				),
				'context'     => array( 'view', 'edit', 'embed' ),
			),
		)
	);
}
add_action( 'rest_api_init', 'learning_editors_choice_register_rest_field' );
