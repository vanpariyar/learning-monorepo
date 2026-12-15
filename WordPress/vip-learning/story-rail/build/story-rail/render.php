<?php
/**
 * Server-side rendering for the Story Rail block.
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

$category_id = isset( $attributes['categoryId'] ) ? absint( $attributes['categoryId'] ) : 0;

// Render nothing on the frontend (including no wrapper element) when no category is chosen.
if ( $category_id <= 0 ) {
	return;
}

$number_of_stories = learning_story_rail_clamp_count( $attributes['numberOfStories'] ?? 5 );
$show_publish_date = ! empty( $attributes['showPublishDate'] );
$pinned_story_ids  = learning_story_rail_normalize_pinned_ids( $attributes['pinnedStoryIds'] ?? array() );

$stories       = learning_story_rail_get_stories( $category_id, $number_of_stories, $pinned_story_ids );
$category_term = get_term( $category_id, 'category' );
$heading_text  = ( $category_term instanceof WP_Term )
	? $category_term->name
	: __( 'Story Rail', 'story-rail' );

$heading_id         = wp_unique_id( 'story-rail-heading-' );
$wrapper_attributes = get_block_wrapper_attributes(
	array(
		'class'           => 'story-rail',
		'aria-labelledby' => $heading_id,
	)
);
?>
<section <?php echo $wrapper_attributes; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?>>
	<header class="story-rail__header">
		<h2 id="<?php echo esc_attr( $heading_id ); ?>" class="story-rail__heading">
			<?php echo esc_html( $heading_text ); ?>
		</h2>
	</header>

	<?php if ( empty( $stories ) ) : ?>
		<p class="story-rail__empty">
			<?php esc_html_e( 'No published stories found in this category.', 'story-rail' ); ?>
		</p>
	<?php else : ?>
		<ol class="story-rail__list">
			<?php foreach ( $stories as $story_entry ) : ?>
				<?php
				$story     = $story_entry['post'];
				$is_pinned = ! empty( $story_entry['is_pinned'] );
				$title     = get_the_title( $story );
				if ( '' === $title ) {
					$title = __( '(no title)', 'story-rail' );
				}
				?>
				<li class="story-rail__item<?php echo $is_pinned ? ' story-rail__item--pinned' : ''; ?>">
					<div class="story-rail__item-main">
						<?php if ( $is_pinned ) : ?>
							<span class="story-rail__badge">
								<?php esc_html_e( 'Pinned', 'story-rail' ); ?>
							</span>
						<?php endif; ?>
						<a class="story-rail__link" href="<?php echo esc_url( get_permalink( $story ) ); ?>">
							<?php echo esc_html( $title ); ?>
						</a>
					</div>
					<?php if ( $show_publish_date ) : ?>
						<time
							class="story-rail__date"
							datetime="<?php echo esc_attr( get_the_date( DATE_W3C, $story ) ); ?>"
						>
							<?php echo esc_html( get_the_date( '', $story ) ); ?>
						</time>
					<?php endif; ?>
				</li>
			<?php endforeach; ?>
		</ol>
	<?php endif; ?>
</section>
