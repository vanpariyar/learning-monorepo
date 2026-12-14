<?php
/**
 * Unit checks for EditorsChoice\PostIdExtractor.
 *
 * @package Learning
 */

use EditorsChoice\PostIdExtractor;

define( 'ABSPATH', __DIR__ . '/' );

require_once dirname( __DIR__, 2 ) . '/vendor/autoload.php';

function ec_assert_same( $expected, $actual, $message ) {
	if ( $expected !== $actual ) {
		fwrite( STDERR, "FAIL: {$message}\nExpected: " . var_export( $expected, true ) . "\nActual: " . var_export( $actual, true ) . "\n" );
		exit( 1 );
	}
}

$extractor = new PostIdExtractor();

ec_assert_same(
	array(),
	$extractor->extract_from_blocks( array() ),
	'Empty block list returns empty array'
);

ec_assert_same(
	array( 12, 5, 8 ),
	$extractor->extract_from_blocks(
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
