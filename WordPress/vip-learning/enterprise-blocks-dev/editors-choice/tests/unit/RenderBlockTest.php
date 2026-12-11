<?php
/**
 * Unit tests for src/editors-choice/render.php using Brain Monkey and PHPUnit.
 *
 * @package Learning
 */

namespace EditorsChoice\Tests;

use Brain\Monkey\Functions;
use PHPUnit\Framework\Attributes\DataProvider;

class RenderBlockTest extends TestCase {
	private function render_block( array $attributes = array(), string $content = '', ?object $block = null ): string {
		ob_start();
		include dirname( __DIR__, 2 ) . '/src/editors-choice/render.php';
		return (string) ob_get_clean();
	}

	/**
	 * @return array<string, array{attributes: array<string, mixed>}>
	 */
	public static function provide_empty_or_invalid_attributes(): array {
		return array(
			'missing selectedPosts'          => array(
				'attributes' => array(),
			),
			'non-array selectedPosts'        => array(
				'attributes' => array( 'selectedPosts' => '1,2,3' ),
			),
			'empty selectedPosts array'      => array(
				'attributes' => array( 'selectedPosts' => array() ),
			),
			'only invalid post IDs provided' => array(
				'attributes' => array( 'selectedPosts' => array( 0, -4, 1.5, 'invalid', null ) ),
			),
		);
	}

	/**
	 * @param array<string, mixed> $attributes Block attributes.
	 */
	#[DataProvider( 'provide_empty_or_invalid_attributes' )]
	public function test_render_outputs_nothing_when_no_valid_ids( array $attributes ): void {
		Functions\expect( 'get_posts' )->never();
		Functions\expect( 'get_block_wrapper_attributes' )->never();

		$this->assertSame( '', $this->render_block( $attributes ) );
	}

	public function test_render_outputs_nothing_when_get_posts_returns_empty(): void {
		Functions\expect( 'get_posts' )
			->once()
			->with(
				array(
					'post__in'       => array( 11, 22 ),
					'post_type'      => 'post',
					'post_status'    => 'publish',
					'orderby'        => 'post__in',
					'posts_per_page' => 2,
					'no_found_rows'  => true,
				)
			)
			->andReturn( array() );

		Functions\expect( 'get_block_wrapper_attributes' )->never();

		$this->assertSame(
			'',
			$this->render_block( array( 'selectedPosts' => array( 11, 22 ) ) )
		);
	}

	public function test_render_sanitizes_deduplicates_caps_at_three_and_escapes_titles(): void {
		Functions\stubEscapeFunctions();

		$post_one   = (object) array( 'ID' => 10 );
		$post_two   = (object) array( 'ID' => 20 );
		$post_three = (object) array( 'ID' => 30 );

		Functions\expect( 'get_posts' )
			->once()
			->with(
				array(
					'post__in'       => array( 10, 20, 30 ),
					'post_type'      => 'post',
					'post_status'    => 'publish',
					'orderby'        => 'post__in',
					'posts_per_page' => 3,
					'no_found_rows'  => true,
				)
			)
			->andReturn( array( $post_one, $post_two, $post_three ) );

		Functions\expect( 'get_block_wrapper_attributes' )
			->once()
			->andReturn( 'class="wp-block-learning-editors-choice"' );

		Functions\expect( 'get_the_title' )
			->times( 3 )
			->andReturnUsing(
				static function ( $post ) {
					return match ( $post->ID ) {
						10 => 'First Post',
						20 => 'Second & <Third>',
						30 => 'Third Post',
					};
				}
			);

		$output = $this->render_block(
			array(
				'selectedPosts' => array( 0, -3, 1.5, '10', 20, 10, 30, 40 ),
			)
		);

		$this->assertStringContainsString( '<div class="wp-block-learning-editors-choice">', $output );
		$this->assertStringContainsString( '<ul class="editors-choice-list">', $output );
		$this->assertStringContainsString( '<li>First Post</li>', $output );
		$this->assertStringContainsString( '<li>Second &amp; &lt;Third&gt;</li>', $output );
		$this->assertStringContainsString( '<li>Third Post</li>', $output );
	}
}
