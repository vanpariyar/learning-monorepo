<?php
/**
 * Server-side rendering for the Editors Choice block.
 *
 * @var array    $attributes Block attributes.
 * @var string   $content    Block default content.
 * @var WP_Block $block      Block instance.
 *
 * @package Learning
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

$selected_ids = array_slice(
	array_values(
		array_unique(
			array_filter(
				array_map(
					function ( $raw_id ) {
						$id = filter_var( $raw_id, FILTER_VALIDATE_INT );
						return ( false !== $id && $id > 0 ) ? $id : 0;
					},
					is_array( $attributes['selectedPosts'] ?? null ) ? $attributes['selectedPosts'] : array()
				)
			)
		)
	),
	0,
	3
);

if ( empty( $selected_ids ) ) {
	return;
}

$selected_posts = get_posts(
	array(
		'post__in'       => $selected_ids,
		'post_type'      => 'post',
		'post_status'    => 'publish',
		'orderby'        => 'post__in',
		'posts_per_page' => count( $selected_ids ),
		'no_found_rows'  => true,
	)
);

if ( empty( $selected_posts ) ) {
	return;
}
?>
<div <?php echo get_block_wrapper_attributes(); ?>>
	<ul class="editors-choice-list">
		<?php foreach ( $selected_posts as $selected_post ) : ?>
			<li><?php echo esc_html( get_the_title( $selected_post ) ); ?></li>
		<?php endforeach; ?>
	</ul>
</div>
