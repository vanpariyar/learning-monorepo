<?php
/**
 * Plugin Name:       Story Rail
 * Description:       Newsroom Story Rail block displaying category stories with up to two pinned stories.
 * Version:           0.1.0
 * Requires at least: 6.8
 * Requires PHP:      7.4
 * Author:            The WordPress Contributors
 * License:           GPL-2.0-or-later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       story-rail
 *
 * @package Learning
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit; // Exit if accessed directly.
}

const LEARNING_STORY_RAIL_META_KEY = '_story_rail_pinned_data';
const LEARNING_STORY_RAIL_MAX_PINS = 2;

/**
 * Registers the block(s) metadata from `blocks-manifest.php` and registers the block type(s).
 */
function learning_story_rail_block_init() {
	wp_register_block_types_from_metadata_collection( __DIR__ . '/build', __DIR__ . '/build/blocks-manifest.php' );
}
add_action( 'init', 'learning_story_rail_block_init' );

/**
 * Normalizes an array of pinned story IDs to positive unique integers, capped at the max pin count.
 *
 * @param mixed $raw_ids Raw attribute value.
 * @return int[]
 */
function learning_story_rail_normalize_pinned_ids( $raw_ids ) {
	if ( ! is_array( $raw_ids ) ) {
		return array();
	}

	$normalized = array();
	foreach ( $raw_ids as $raw_id ) {
		$id = absint( $raw_id );
		if ( $id > 0 && ! in_array( $id, $normalized, true ) ) {
			$normalized[] = $id;
			if ( count( $normalized ) >= LEARNING_STORY_RAIL_MAX_PINS ) {
				break;
			}
		}
	}

	return $normalized;
}

/**
 * Clamps the number of displayed stories to the supported range (3 to 8, default 5).
 *
 * @param mixed $raw_count Raw count value.
 * @return int
 */
function learning_story_rail_clamp_count( $raw_count ) {
	if ( ! is_numeric( $raw_count ) ) {
		return 5;
	}

	return max( 3, min( 8, absint( $raw_count ) ) );
}

/**
 * Queries pinned and latest published stories for a Story Rail block instance.
 *
 * Pinned stories appear first in pinned order. Unpublished, trashed, deleted, or
 * out-of-category pinned stories are skipped and remaining slots are filled with
 * the latest published stories in the category, with no duplicates.
 *
 * @param int   $category_id Selected category term ID.
 * @param int   $limit       Number of stories to display (3 to 8).
 * @param int[] $pinned_ids  Pinned story IDs (max 2).
 * @return array<int, array{post: WP_Post, is_pinned: bool}>
 */
function learning_story_rail_get_stories( $category_id, $limit, $pinned_ids = array() ) {
	$category_id = absint( $category_id );
	if ( $category_id <= 0 ) {
		return array();
	}

	$limit      = learning_story_rail_clamp_count( $limit );
	$pinned_ids = learning_story_rail_normalize_pinned_ids( $pinned_ids );

	$items    = array();
	$used_ids = array();

	if ( ! empty( $pinned_ids ) ) {
		$pinned_query = new WP_Query(
			array(
				'post_type'              => 'post',
				'post_status'            => 'publish',
				'category__in'           => array( $category_id ),
				'post__in'               => $pinned_ids,
				'orderby'                => 'post__in',
				'posts_per_page'         => count( $pinned_ids ),
				'no_found_rows'          => true,
				'ignore_sticky_posts'    => true,
				'update_post_meta_cache' => false,
			)
		);

		foreach ( $pinned_query->posts as $pinned_post ) {
			if ( ! $pinned_post instanceof WP_Post ) {
				continue;
			}
			$used_ids[] = $pinned_post->ID;
			$items[]    = array(
				'post'      => $pinned_post,
				'is_pinned' => true,
			);
			if ( count( $items ) >= $limit ) {
				return $items;
			}
		}
	}

	$remaining = $limit - count( $items );
	if ( $remaining > 0 ) {
		$latest_args = array(
			'post_type'              => 'post',
			'post_status'            => 'publish',
			'category__in'           => array( $category_id ),
			'orderby'                => 'date',
			'order'                  => 'DESC',
			'posts_per_page'         => $remaining,
			'no_found_rows'          => true,
			'ignore_sticky_posts'    => true,
			'update_post_meta_cache' => false,
		);

		if ( ! empty( $used_ids ) ) {
			$latest_args['post__not_in'] = $used_ids;
		}

		$latest_query = new WP_Query( $latest_args );

		foreach ( $latest_query->posts as $latest_post ) {
			if ( ! $latest_post instanceof WP_Post ) {
				continue;
			}
			$items[] = array(
				'post'      => $latest_post,
				'is_pinned' => false,
			);
		}
	}

	return $items;
}

/**
 * Recursively extracts Story Rail block configurations from parsed blocks.
 *
 * @param array $blocks Parsed blocks array from parse_blocks().
 * @return array<int, array{category_id: int, number_of_stories: int, pinned_story_ids: int[]}>
 */
function learning_story_rail_extract_blocks_data( array $blocks ) {
	$extracted = array();

	foreach ( $blocks as $block ) {
		if ( ! is_array( $block ) ) {
			continue;
		}

		if ( isset( $block['blockName'] ) && 'learning/story-rail' === $block['blockName'] ) {
			$attrs       = isset( $block['attrs'] ) && is_array( $block['attrs'] ) ? $block['attrs'] : array();
			$extracted[] = array(
				'category_id'       => isset( $attrs['categoryId'] ) ? absint( $attrs['categoryId'] ) : 0,
				'number_of_stories' => learning_story_rail_clamp_count( $attrs['numberOfStories'] ?? 5 ),
				'pinned_story_ids'  => learning_story_rail_normalize_pinned_ids( $attrs['pinnedStoryIds'] ?? array() ),
			);
		}

		if ( ! empty( $block['innerBlocks'] ) && is_array( $block['innerBlocks'] ) ) {
			$extracted = array_merge( $extracted, learning_story_rail_extract_blocks_data( $block['innerBlocks'] ) );
		}
	}

	return $extracted;
}

/**
 * Syncs Story Rail pinned story metadata to post meta on post save.
 *
 * Block attributes in post_content remain the canonical source of truth;
 * post meta serves as a fast, structured index for API consumers without HTML parsing.
 *
 * @param int     $post_id Post ID.
 * @param WP_Post $post    Post object.
 */
function learning_story_rail_sync_post_meta( $post_id, $post ) {
	if ( wp_is_post_revision( $post_id ) || wp_is_post_autosave( $post_id ) ) {
		return;
	}

	if ( ! $post instanceof WP_Post || empty( $post->post_content ) ) {
		delete_post_meta( $post_id, LEARNING_STORY_RAIL_META_KEY );
		return;
	}

	$blocks_data = learning_story_rail_extract_blocks_data( parse_blocks( $post->post_content ) );
	if ( empty( $blocks_data ) ) {
		delete_post_meta( $post_id, LEARNING_STORY_RAIL_META_KEY );
		return;
	}

	update_post_meta( $post_id, LEARNING_STORY_RAIL_META_KEY, $blocks_data );
}
add_action( 'save_post', 'learning_story_rail_sync_post_meta', 10, 2 );

/**
 * Registers the REST API endpoint exposing pinned story IDs for a given post.
 */
function learning_story_rail_register_rest_routes() {
	register_rest_route(
		'story-rail/v1',
		'/posts/(?P<id>\d+)/pinned',
		array(
			'methods'             => WP_REST_Server::READABLE,
			'callback'            => 'learning_story_rail_rest_get_pinned_ids',
			'permission_callback' => 'learning_story_rail_rest_permissions_check',
			'args'                => array(
				'id' => array(
					'description' => __( 'Unique identifier for the post.', 'story-rail' ),
					'type'        => 'integer',
					'required'    => true,
				),
			),
		)
	);
}
add_action( 'rest_api_init', 'learning_story_rail_register_rest_routes' );

/**
 * Checks whether the current requester can read the target post's pinned story data.
 *
 * @param WP_REST_Request $request REST request.
 * @return bool
 */
function learning_story_rail_rest_permissions_check( WP_REST_Request $request ) {
	$post_id = absint( $request['id'] );
	$post    = get_post( $post_id );

	if ( ! $post instanceof WP_Post ) {
		return true; // Let callback return a clean 404.
	}

	if ( 'publish' === $post->post_status ) {
		$post_type_obj = get_post_type_object( $post->post_type );
		if ( $post_type_obj && $post_type_obj->public ) {
			return true;
		}
	}

	return current_user_can( 'read_post', $post_id );
}

/**
 * Returns pinned story IDs for a given post without parsing HTML on read.
 *
 * @param WP_REST_Request $request REST request.
 * @return WP_REST_Response|WP_Error
 */
function learning_story_rail_rest_get_pinned_ids( WP_REST_Request $request ) {
	$post_id = absint( $request['id'] );
	$post    = get_post( $post_id );

	if ( ! $post instanceof WP_Post ) {
		return new WP_Error(
			'rest_post_invalid_id',
			__( 'Invalid post ID.', 'story-rail' ),
			array( 'status' => 404 )
		);
	}

	$stored = get_post_meta( $post_id, LEARNING_STORY_RAIL_META_KEY, true );
	if ( is_array( $stored ) ) {
		$blocks_data = $stored;
		$storage     = 'post_meta';
	} else {
		$blocks_data = learning_story_rail_extract_blocks_data( parse_blocks( $post->post_content ) );
		$storage     = 'parsed_blocks_fallback';
	}

	$aggregated_ids = array();
	$indexed_blocks = array();

	foreach ( $blocks_data as $index => $block_entry ) {
		$pins = learning_story_rail_normalize_pinned_ids( $block_entry['pinned_story_ids'] ?? array() );
		foreach ( $pins as $pin_id ) {
			if ( ! in_array( $pin_id, $aggregated_ids, true ) ) {
				$aggregated_ids[] = $pin_id;
			}
		}

		$indexed_blocks[] = array(
			'index'             => $index,
			'category_id'       => absint( $block_entry['category_id'] ?? 0 ),
			'number_of_stories' => learning_story_rail_clamp_count( $block_entry['number_of_stories'] ?? 5 ),
			'pinned_story_ids'  => $pins,
		);
	}

	return rest_ensure_response(
		array(
			'post_id'          => $post_id,
			'storage'          => $storage,
			'pinned_story_ids' => $aggregated_ids,
			'blocks'           => $indexed_blocks,
		)
	);
}
