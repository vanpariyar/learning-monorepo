<?php
/**
 * Server-side renderer for the Editors Choice block.
 *
 * @package Learning
 */

namespace EditorsChoice;

use EditorsChoice\Traits\PostIdSanitizer;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class BlockRenderer {
	use PostIdSanitizer;

	public const MAX_POSTS = 3;

	/**
	 * Fetches published posts for the sanitized block attributes.
	 *
	 * @param array $attributes Block attributes.
	 * @return array<\WP_Post|object>
	 */
	public function get_selected_posts( array $attributes ): array {
		$selected_ids = $this->sanitize_post_ids(
			$attributes['selectedPosts'] ?? array(),
			self::MAX_POSTS
		);

		if ( empty( $selected_ids ) ) {
			return array();
		}

		$posts = get_posts(
			array(
				'post__in'       => $selected_ids,
				'post_type'      => 'post',
				'post_status'    => 'publish',
				'orderby'        => 'post__in',
				'posts_per_page' => count( $selected_ids ),
				'no_found_rows'  => true,
			)
		);

		return is_array( $posts ) ? $posts : array();
	}

	/**
	 * Renders the Editors Choice block HTML.
	 *
	 * @param array $attributes Block attributes.
	 * @return string
	 */
	public function render( array $attributes ): string {
		$selected_posts = $this->get_selected_posts( $attributes );

		if ( empty( $selected_posts ) ) {
			return '';
		}

		ob_start();
		?>
<div <?php echo get_block_wrapper_attributes(); ?>>
	<ul class="editors-choice-list">
		<?php foreach ( $selected_posts as $selected_post ) : ?>
			<li><?php echo esc_html( get_the_title( $selected_post ) ); ?></li>
		<?php endforeach; ?>
	</ul>
</div>
		<?php

		return trim( (string) ob_get_clean() );
	}
}
