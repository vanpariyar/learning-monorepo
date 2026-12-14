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

use EditorsChoice\BlockRenderer;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

$output = ( new BlockRenderer() )->render( is_array( $attributes ?? null ) ? $attributes : array() );

if ( '' !== $output ) {
	echo $output; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
}
