<?php
/**
 * Contract for classes that register WordPress hooks.
 *
 * @package Learning
 */

namespace EditorsChoice\Contracts;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

interface Hookable {
	/**
	 * Registers WordPress hooks for this component.
	 */
	public function register(): void;
}
