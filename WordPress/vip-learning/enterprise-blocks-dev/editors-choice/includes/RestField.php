<?php
/**
 * REST API field registration for Editors Choice selected post IDs.
 *
 * @package Learning
 */

namespace EditorsChoice;

use EditorsChoice\Contracts\Hookable;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class RestField implements Hookable {
	public const FIELD_NAME   = 'editors_choice_post_ids';
	public const OBJECT_TYPES = array( 'post', 'page' );

	/**
	 * Block post ID extractor.
	 *
	 * @var PostIdExtractor
	 */
	private PostIdExtractor $extractor;

	/**
	 * Constructor.
	 *
	 * @param PostIdExtractor|null $extractor Optional extractor instance.
	 */
	public function __construct( ?PostIdExtractor $extractor = null ) {
		$this->extractor = $extractor ?? new PostIdExtractor();
	}

	/**
	 * Registers WordPress hooks for the REST API field.
	 */
	public function register(): void {
		add_action( 'rest_api_init', array( $this, 'register_field' ) );
	}

	/**
	 * Registers the editors_choice_post_ids REST field on post and page endpoints.
	 */
	public function register_field(): void {
		register_rest_field(
			self::OBJECT_TYPES,
			self::FIELD_NAME,
			array(
				'get_callback' => array( $this, 'get_field_value' ),
				'schema'       => $this->get_schema(),
			)
		);
	}

	/**
	 * Resolves selected post IDs from the post's block content.
	 *
	 * @param array $post_data REST post object array.
	 * @return int[]
	 */
	public function get_field_value( array $post_data ): array {
		$post_id = isset( $post_data['id'] ) ? absint( $post_data['id'] ) : 0;
		$post    = $post_id ? get_post( $post_id ) : null;

		if ( ! $post ) {
			return array();
		}

		return $this->extractor->extract_from_blocks( parse_blocks( $post->post_content ) );
	}

	/**
	 * Returns the JSON schema for the editors_choice_post_ids REST field.
	 *
	 * @return array<string, mixed>
	 */
	public function get_schema(): array {
		return array(
			'description' => __( 'Selected post IDs from Editors Choice blocks.', 'editors-choice' ),
			'type'        => 'array',
			'items'       => array(
				'type' => 'integer',
			),
			'context'     => array( 'view', 'edit', 'embed' ),
		);
	}
}
