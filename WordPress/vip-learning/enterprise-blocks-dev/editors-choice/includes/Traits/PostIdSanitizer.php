<?php
/**
 * Trait for normalizing selected post IDs.
 *
 * @package Learning
 */

namespace EditorsChoice\Traits;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

trait PostIdSanitizer {
	/**
	 * Sanitizes and deduplicates raw post IDs into positive integers.
	 *
	 * @param mixed $raw_ids Raw post ID list.
	 * @param int   $limit   Optional max number of IDs to return (0 for unlimited).
	 * @return int[]
	 */
	protected function sanitize_post_ids( $raw_ids, int $limit = 0 ): array {
		if ( ! is_array( $raw_ids ) ) {
			return array();
		}

		$ids = array();

		foreach ( $raw_ids as $raw_id ) {
			$id = filter_var( $raw_id, FILTER_VALIDATE_INT );
			if ( false !== $id && $id > 0 ) {
				$ids[] = $id;
			}
		}

		$ids = array_values( array_unique( $ids ) );

		if ( $limit > 0 ) {
			return array_slice( $ids, 0, $limit );
		}

		return $ids;
	}
}
