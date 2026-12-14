<?php
/**
 * Reusable Singleton trait.
 *
 * @package Learning
 */

namespace EditorsChoice\Traits;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

trait Singleton {
	/**
	 * Cached singleton instances keyed by class name.
	 *
	 * @var array<class-string, static>
	 */
	private static array $instances = array();

	/**
	 * Prevent direct instantiation.
	 */
	protected function __construct() {}

	/**
	 * Prevent cloning.
	 */
	final protected function __clone() {}

	/**
	 * Prevent unserializing.
	 *
	 * @throws \RuntimeException Always throws to disallow unserialization.
	 */
	public function __wakeup(): void {
		throw new \RuntimeException( 'Cannot unserialize singleton.' );
	}

	/**
	 * Returns the singleton instance for the called class.
	 *
	 * @return static
	 */
	public static function get_instance() {
		$class = static::class;

		if ( ! isset( self::$instances[ $class ] ) ) {
			self::$instances[ $class ] = new static();
		}

		return self::$instances[ $class ];
	}
}
