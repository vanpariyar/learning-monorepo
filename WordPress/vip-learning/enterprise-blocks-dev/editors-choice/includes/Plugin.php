<?php
/**
 * Main plugin bootstrapper.
 *
 * @package Learning
 */

namespace EditorsChoice;

use EditorsChoice\Contracts\Hookable;
use EditorsChoice\Traits\Singleton;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

final class Plugin {
	use Singleton;

	/**
	 * Root plugin directory.
	 *
	 * @var string
	 */
	private string $plugin_dir;

	/**
	 * Whether plugin services have been registered.
	 *
	 * @var bool
	 */
	private bool $initialized = false;

	/**
	 * Registered hookable services.
	 *
	 * @var Hookable[]
	 */
	private array $services = array();

	/**
	 * Initializes default plugin services.
	 */
	protected function __construct() {
		$this->plugin_dir = dirname( __DIR__ );
		$this->services   = array(
			new BlockRegistrar( $this->plugin_dir ),
			new RestField( new PostIdExtractor() ),
		);
	}

	/**
	 * Registers all plugin services once.
	 */
	public function init(): void {
		if ( $this->initialized ) {
			return;
		}

		foreach ( $this->services as $service ) {
			$service->register();
		}

		$this->initialized = true;
	}

	/**
	 * Returns the plugin root directory path.
	 *
	 * @return string
	 */
	public function get_plugin_dir(): string {
		return $this->plugin_dir;
	}

	/**
	 * Returns the registered hookable services.
	 *
	 * @return Hookable[]
	 */
	public function get_services(): array {
		return $this->services;
	}
}
