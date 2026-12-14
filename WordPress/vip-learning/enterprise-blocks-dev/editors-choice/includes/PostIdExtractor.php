<?php
/**
 * Extracts selected post IDs from parsed block trees.
 *
 * @package Learning
 */

namespace EditorsChoice;

use EditorsChoice\Traits\PostIdSanitizer;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class PostIdExtractor {
	use PostIdSanitizer;

	public const BLOCK_NAME = 'learning/editors-choice';

	/**
	 * Extracts selected post IDs from Editors Choice blocks in parsed block trees.
	 *
	 * @param array $blocks Parsed blocks returned by parse_blocks().
	 * @return int[] Deduplicated list of selected post IDs.
	 */
	public function extract_from_blocks( array $blocks ): array {
		$ids = array();

		foreach ( $blocks as $block ) {
			if ( ! is_array( $block ) ) {
				continue;
			}

			if ( self::BLOCK_NAME === ( $block['blockName'] ?? '' ) ) {
				$raw_ids = $block['attrs']['selectedPosts'] ?? array();
				$ids     = array_merge( $ids, $this->sanitize_post_ids( $raw_ids ) );
			}

			if ( ! empty( $block['innerBlocks'] ) && is_array( $block['innerBlocks'] ) ) {
				$ids = array_merge( $ids, $this->extract_from_blocks( $block['innerBlocks'] ) );
			}
		}

		return array_values( array_unique( $ids ) );
	}
}
