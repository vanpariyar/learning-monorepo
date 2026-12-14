<?php
/**
 * Block metadata registration handler.
 *
 * @package Learning
 */

namespace EditorsChoice;

use EditorsChoice\Contracts\Hookable;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class BlockRegistrar implements Hookable {
	/**
	 * Path to the compiled blocks directory.
	 *
	 * @var string
	 */
	private string $build_dir;

	/**
	 * Path to the blocks manifest file.
	 *
	 * @var string
	 */
	private string $manifest_path;

	/**
	 * Constructor.
	 *
	 * @param string $plugin_dir Root plugin directory path.
	 */
	public function __construct( string $plugin_dir ) {
		$plugin_dir          = rtrim( $plugin_dir, '/\\' );
		$this->build_dir     = $plugin_dir . '/build';
		$this->manifest_path = $this->build_dir . '/blocks-manifest.php';
	}

	/**
	 * Registers WordPress hooks for block registration.
	 */
	public function register(): void {
		add_action( 'init', array( $this, 'register_blocks' ) );
	}

	/**
	 * Registers block types from the generated metadata collection.
	 *
	 * @see https://make.wordpress.org/core/2025/03/13/more-efficient-block-type-registration-in-6-8/
	 * @see https://make.wordpress.org/core/2024/10/17/new-block-type-registration-apis-to-improve-performance-in-wordpress-6-7/
	 */
	public function register_blocks(): void {
		wp_register_block_types_from_metadata_collection( $this->build_dir, $this->manifest_path );
	}
}
