<?php
/**
 * Unit tests for EditorsChoice OOP classes using Brain Monkey and PHPUnit.
 *
 * @package Learning
 */

namespace EditorsChoice\Tests;

use Brain\Monkey\Actions;
use Brain\Monkey\Functions;
use EditorsChoice\BlockRegistrar;
use EditorsChoice\Contracts\Hookable;
use EditorsChoice\Plugin;
use EditorsChoice\PostIdExtractor;
use EditorsChoice\RestField;
use PHPUnit\Framework\Attributes\DataProvider;

class EditorsChoiceTest extends TestCase {
	public function test_plugin_singleton_and_registered_services(): void {
		$plugin = Plugin::get_instance();

		$this->assertSame( $plugin, Plugin::get_instance() );
		$this->assertSame( dirname( __DIR__, 2 ), $plugin->get_plugin_dir() );
		$this->assertCount( 2, $plugin->get_services() );

		foreach ( $plugin->get_services() as $service ) {
			$this->assertInstanceOf( Hookable::class, $service );
		}

		$this->expectException( \RuntimeException::class );
		$plugin->__wakeup();
	}

	public function test_block_registrar_registers_block_types_from_metadata_collection(): void {
		$plugin_dir = dirname( __DIR__, 2 );
		$registrar  = new BlockRegistrar( $plugin_dir . '/' );

		Actions\expectAdded( 'init' )
			->once()
			->with( array( $registrar, 'register_blocks' ) );

		$registrar->register();

		Functions\expect( 'wp_register_block_types_from_metadata_collection' )
			->once()
			->with( $plugin_dir . '/build', $plugin_dir . '/build/blocks-manifest.php' );

		$registrar->register_blocks();
	}

	/**
	 * @return array<string, array{blocks: array<int, mixed>, expected: int[]}>
	 */
	public static function provide_extract_post_ids_cases(): array {
		return array(
			'empty block list'               => array(
				'blocks'   => array(),
				'expected' => array(),
			),
			'non-array block entries'        => array(
				'blocks'   => array( null, 'invalid', 123 ),
				'expected' => array(),
			),
			'non-matching blocks only'       => array(
				'blocks'   => array(
					array(
						'blockName' => 'core/paragraph',
						'attrs'     => array( 'selectedPosts' => array( 1, 2 ) ),
					),
					array(
						'attrs' => array(),
					),
				),
				'expected' => array(),
			),
			'non-array selectedPosts'        => array(
				'blocks'   => array(
					array(
						'blockName' => 'learning/editors-choice',
						'attrs'     => array( 'selectedPosts' => 'invalid' ),
					),
				),
				'expected' => array(),
			),
			'filters invalid and zero/neg'   => array(
				'blocks'   => array(
					array(
						'blockName' => 'learning/editors-choice',
						'attrs'     => array(
							'selectedPosts' => array( 0, -5, 'abc', 1.5, null, '7', 12, 7 ),
						),
					),
				),
				'expected' => array( 7, 12 ),
			),
			'deduplicates across innerBlocks' => array(
				'blocks'   => array(
					array(
						'blockName' => 'learning/editors-choice',
						'attrs'     => array( 'selectedPosts' => array( 12, 5, 0, -3, 12 ) ),
					),
					array(
						'blockName'   => 'core/group',
						'attrs'       => array(),
						'innerBlocks' => array(
							array(
								'blockName'   => 'core/columns',
								'innerBlocks' => array(
									array(
										'blockName' => 'learning/editors-choice',
										'attrs'     => array( 'selectedPosts' => array( 8, 5, 19 ) ),
									),
								),
							),
						),
					),
				),
				'expected' => array( 12, 5, 8, 19 ),
			),
		);
	}

	/**
	 * @param array<int, mixed> $blocks   Parsed blocks.
	 * @param int[]             $expected Expected post IDs.
	 */
	#[DataProvider( 'provide_extract_post_ids_cases' )]
	public function test_extract_post_ids( array $blocks, array $expected ): void {
		$extractor = new PostIdExtractor();

		$this->assertSame( $expected, $extractor->extract_from_blocks( $blocks ) );
	}

	public function test_register_rest_field_registers_schema_and_resolves_post_ids(): void {
		Functions\stubTranslationFunctions();

		$captured_args = null;
		$rest_field    = new RestField();

		Actions\expectAdded( 'rest_api_init' )
			->once()
			->with( array( $rest_field, 'register_field' ) );

		$rest_field->register();

		Functions\expect( 'register_rest_field' )
			->once()
			->with(
				array( 'post', 'page' ),
				'editors_choice_post_ids',
				\Mockery::on(
					function ( $args ) use ( &$captured_args ) {
						$captured_args = $args;
						return is_array( $args ) && is_callable( $args['get_callback'] ?? null );
					}
				)
			);

		$rest_field->register_field();

		$this->assertIsArray( $captured_args );
		$this->assertSame(
			array(
				'description' => 'Selected post IDs from Editors Choice blocks.',
				'type'        => 'array',
				'items'       => array(
					'type' => 'integer',
				),
				'context'     => array( 'view', 'edit', 'embed' ),
			),
			$captured_args['schema']
		);

		$callback = $captured_args['get_callback'];

		// Missing ID does not call absint or get_post and returns empty array.
		Functions\expect( 'absint' )->never();
		Functions\expect( 'get_post' )->never();
		$this->assertSame( array(), $callback( array() ) );
	}

	public function test_rest_field_callback_returns_empty_when_id_resolves_to_zero(): void {
		Functions\stubTranslationFunctions();

		$callback   = null;
		$rest_field = new RestField();

		Functions\expect( 'register_rest_field' )
			->once()
			->andReturnUsing(
				static function ( $object_type, $attribute, $args ) use ( &$callback ) {
					$callback = $args['get_callback'];
				}
			);

		$rest_field->register_field();

		Functions\expect( 'absint' )
			->once()
			->with( '0' )
			->andReturn( 0 );

		Functions\expect( 'get_post' )->never();

		$this->assertSame( array(), $callback( array( 'id' => '0' ) ) );
	}

	public function test_rest_field_callback_returns_empty_when_post_not_found(): void {
		Functions\stubTranslationFunctions();

		$callback   = null;
		$rest_field = new RestField();

		Functions\expect( 'register_rest_field' )
			->once()
			->andReturnUsing(
				static function ( $object_type, $attribute, $args ) use ( &$callback ) {
					$callback = $args['get_callback'];
				}
			);

		$rest_field->register_field();

		Functions\expect( 'absint' )
			->once()
			->with( '999' )
			->andReturn( 999 );

		Functions\expect( 'get_post' )
			->once()
			->with( 999 )
			->andReturn( null );

		Functions\expect( 'parse_blocks' )->never();

		$this->assertSame( array(), $callback( array( 'id' => '999' ) ) );
	}

	public function test_rest_field_callback_parses_post_content_and_extracts_ids(): void {
		Functions\stubTranslationFunctions();

		$callback   = null;
		$rest_field = new RestField();

		Functions\expect( 'register_rest_field' )
			->once()
			->andReturnUsing(
				static function ( $object_type, $attribute, $args ) use ( &$callback ) {
					$callback = $args['get_callback'];
				}
			);

		$rest_field->register_field();

		$post = (object) array(
			'ID'           => 42,
			'post_content' => '<!-- wp:learning/editors-choice {"selectedPosts":[10,20,10]} /-->',
		);

		Functions\expect( 'absint' )
			->once()
			->with( 42 )
			->andReturn( 42 );

		Functions\expect( 'get_post' )
			->once()
			->with( 42 )
			->andReturn( $post );

		Functions\expect( 'parse_blocks' )
			->once()
			->with( $post->post_content )
			->andReturn(
				array(
					array(
						'blockName' => 'learning/editors-choice',
						'attrs'     => array( 'selectedPosts' => array( 10, 20, 10 ) ),
					),
				)
			);

		$this->assertSame( array( 10, 20 ), $callback( array( 'id' => 42 ) ) );
	}
}
