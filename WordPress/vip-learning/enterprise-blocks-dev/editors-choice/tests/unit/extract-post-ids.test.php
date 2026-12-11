<?php
/**
 * Unit checks for learning_editors_choice_extract_post_ids().
 *
 * @package Learning
 */

define( 'ABSPATH', __DIR__ . '/' );

function add_action() {}
function absint( $maybeint ) {
	return abs( (int) $maybeint );
}
function __( $text ) {
	return $text;
}

require_once dirname( __DIR__, 2 ) . '/editors-choice.php';

function ec_assert_same( $expected, $actual, $message ) {
	if ( $expected !== $actual ) {
		fwrite( STDERR, "FAIL: {$message}\nExpected: " . var_export( $expected, true ) . "\nActual: " . var_export( $actual, true ) . "\n" );
		exit( 1 );
	}
}

ec_assert_same(
	array(),
	learning_editors_choice_extract_post_ids( array() ),
	'Empty block list returns empty array'
);

ec_assert_same(
	array( 12, 5, 8 ),
	learning_editors_choice_extract_post_ids(
		array(
			array(
				'blockName' => 'core/paragraph',
				'attrs'     => array(),
			),
			array(
				'blockName' => 'learning/editors-choice',
				'attrs'     => array( 'selectedPosts' => array( 12, 5, 0, -3, 12 ) ),
			),
			array(
				'blockName'   => 'core/group',
				'attrs'       => array(),
				'innerBlocks' => array(
					array(
						'blockName' => 'learning/editors-choice',
						'attrs'     => array( 'selectedPosts' => array( 8, 5 ) ),
					),
				),
			),
		)
	),
	'Extracts and deduplicates positive IDs across top-level and nested blocks'
);

echo "All PHP unit checks passed.\n";
