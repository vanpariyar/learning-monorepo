<?php
/**
 * Unit tests for EditorsChoice\BlockRenderer.
 *
 * @package Learning
 */

namespace EditorsChoice\Tests;

use Brain\Monkey\Functions;
use EditorsChoice\BlockRenderer;

class BlockRendererTest extends TestCase {
	public function test_get_selected_posts_returns_empty_without_querying_when_no_valid_ids(): void {
		Functions\expect( 'get_posts' )->never();

		$renderer = new BlockRenderer();

		$this->assertSame( array(), $renderer->get_selected_posts( array() ) );
		$this->assertSame( array(), $renderer->get_selected_posts( array( 'selectedPosts' => 'invalid' ) ) );
		$this->assertSame( array(), $renderer->get_selected_posts( array( 'selectedPosts' => array( 0, -2, 'abc' ) ) ) );
	}

	public function test_get_selected_posts_returns_empty_when_get_posts_returns_non_array(): void {
		Functions\expect( 'get_posts' )
			->once()
			->andReturn( null );

		$renderer = new BlockRenderer();

		$this->assertSame( array(), $renderer->get_selected_posts( array( 'selectedPosts' => array( 5 ) ) ) );
	}

	public function test_render_returns_empty_string_when_no_posts_found(): void {
		Functions\expect( 'get_posts' )
			->once()
			->andReturn( array() );

		Functions\expect( 'get_block_wrapper_attributes' )->never();

		$renderer = new BlockRenderer();

		$this->assertSame( '', $renderer->render( array( 'selectedPosts' => array( 5 ) ) ) );
	}

	public function test_render_caps_at_max_posts_and_escapes_output(): void {
		Functions\stubEscapeFunctions();

		$posts = array(
			(object) array( 'ID' => 1 ),
			(object) array( 'ID' => 2 ),
			(object) array( 'ID' => 3 ),
		);

		Functions\expect( 'get_posts' )
			->once()
			->with(
				array(
					'post__in'       => array( 1, 2, 3 ),
					'post_type'      => 'post',
					'post_status'    => 'publish',
					'orderby'        => 'post__in',
					'posts_per_page' => BlockRenderer::MAX_POSTS,
					'no_found_rows'  => true,
				)
			)
			->andReturn( $posts );

		Functions\expect( 'get_block_wrapper_attributes' )
			->once()
			->andReturn( 'class="wp-block-learning-editors-choice"' );

		Functions\expect( 'get_the_title' )
			->times( 3 )
			->andReturnUsing(
				static function ( $post ): string {
					return 'Post <' . $post->ID . '>';
				}
			);

		$renderer = new BlockRenderer();
		$html     = $renderer->render( array( 'selectedPosts' => array( '1', 2, 1, 3, 4 ) ) );

		$this->assertStringStartsWith( '<div class="wp-block-learning-editors-choice">', $html );
		$this->assertStringEndsWith( '</div>', $html );
		$this->assertStringContainsString( '<li>Post &lt;1&gt;</li>', $html );
		$this->assertStringContainsString( '<li>Post &lt;2&gt;</li>', $html );
		$this->assertStringContainsString( '<li>Post &lt;3&gt;</li>', $html );
		$this->assertStringNotContainsString( 'Post &lt;4&gt;', $html );
	}
}
